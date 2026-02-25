"""Announcements API routes."""
import math
import os
from flask import Blueprint, request, session, jsonify
from werkzeug.utils import secure_filename
from utils.db import get_db
from utils.security import sanitize_input
from decorators import require_auth, require_role

announcements_bp = Blueprint('announcements', __name__)

UPLOAD_FOLDER = os.path.join(os.path.dirname(os.path.dirname(__file__)), 'uploads')
ALLOWED_EXTENSIONS = {'pdf', 'png', 'jpg', 'jpeg', 'gif'}


def allowed_file(filename):
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS


@announcements_bp.route('/')
@require_auth
def list_announcements():
    page = int(request.args.get('page', 1))
    limit = int(request.args.get('limit', 10))
    db = get_db()
    with db.cursor() as cur:
        cur.execute('SELECT COUNT(*) as total FROM announcements WHERE deleted_at IS NULL')
        total = cur.fetchone()['total']
        cur.execute(
            """SELECT a.*, u.name as sent_by_name FROM announcements a
               LEFT JOIN users u ON a.sent_by = u.id WHERE a.deleted_at IS NULL
               ORDER BY a.created_at DESC LIMIT %s OFFSET %s""",
            (limit, (page - 1) * limit)
        )
        rows = cur.fetchall()
    return jsonify(
        success=True,
        data=rows,
        pagination={'total': total, 'page': page, 'limit': limit, 'pages': math.ceil(total / limit) if limit else 0}
    )


@announcements_bp.route('/send', methods=['POST'])
@require_auth
@require_role('admin')
def send_announcement():
    if request.is_json:
        message = (request.get_json() or {}).get('message')
    else:
        message = request.form.get('message')
    if not message:
        return jsonify(success=False, message='Message is required'), 400

    file_path = None
    if 'file' in request.files:
        f = request.files['file']
        if f and f.filename and allowed_file(f.filename):
            os.makedirs(UPLOAD_FOLDER, exist_ok=True)
            filename = secure_filename(f.filename)
            file_path = os.path.join(UPLOAD_FOLDER, filename)
            f.save(file_path)
            file_path = filename

    db = get_db()
    with db.cursor() as cur:
        cur.execute('SELECT id, name, contact FROM customers WHERE deleted_at IS NULL AND contact IS NOT NULL')
        customers = cur.fetchall()
        total_recipients = len(customers)
        cur.execute(
            'INSERT INTO announcements (message, file_path, sent_by, total_recipients) VALUES (%s, %s, %s, %s)',
            (message, file_path, session['user_id'], total_recipients)
        )
        announcement_id = cur.lastrowid
        for c in customers:
            cur.execute(
                'INSERT INTO announcement_logs (announcement_id, customer_id, status, sent_at) VALUES (%s, %s, %s, NOW())',
                (announcement_id, c['id'], 'sent')
            )
    return jsonify(success=True, message=f'Announcement sent to {total_recipients} customers successfully', announcementId=announcement_id)


@announcements_bp.route('/<int:id>/logs')
@require_auth
def announcement_logs(id):
    db = get_db()
    with db.cursor() as cur:
        cur.execute(
            """SELECT al.*, c.name as customer_name, c.contact as customer_contact
               FROM announcement_logs al LEFT JOIN customers c ON al.customer_id = c.id
               WHERE al.announcement_id = %s ORDER BY al.sent_at DESC""",
            (id,)
        )
        rows = cur.fetchall()
    return jsonify(success=True, data=rows)
