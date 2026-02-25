"""Enquiries API routes."""
import math
from flask import Blueprint, request, session, jsonify
from utils.db import get_db
from utils.security import sanitize_input
from decorators import require_auth

enquiries_bp = Blueprint('enquiries', __name__)


def _branch_filter():
    return None if session.get('user_role') == 'admin' else session.get('user_branch_id')


@enquiries_bp.route('/')
@require_auth
def list_enquiries():
    search = (request.args.get('search') or '').strip()
    status = request.args.get('status')
    type_ = request.args.get('type')
    page = int(request.args.get('page', 1))
    limit = int(request.args.get('limit', 10))
    branch_id = _branch_filter()

    where = ['e.deleted_at IS NULL']
    params = []
    if branch_id:
        where.append('e.branch_id = %s')
        params.append(branch_id)
    if search:
        where.append('(c.name LIKE %s OR c.contact LIKE %s OR e.notes LIKE %s)')
        sp = f'%{search}%'
        params.extend([sp, sp, sp])
    if status:
        where.append('e.status = %s')
        params.append(status)
    if type_:
        where.append('e.type = %s')
        params.append(type_)
    where_clause = ' AND '.join(where)

    db = get_db()
    with db.cursor() as cur:
        cur.execute(
            f'SELECT COUNT(*) as total FROM enquiries e LEFT JOIN customers c ON e.customer_id = c.id WHERE {where_clause}',
            params
        )
        total = cur.fetchone()['total']
        cur.execute(
            f"""SELECT e.*, c.name as customer_name, c.contact as customer_contact, c.email as customer_email, b.name as branch_name
                FROM enquiries e LEFT JOIN customers c ON e.customer_id = c.id LEFT JOIN branches b ON e.branch_id = b.id
                WHERE {where_clause} ORDER BY e.created_at DESC LIMIT %s OFFSET %s""",
            params + [limit, (page - 1) * limit]
        )
        rows = cur.fetchall()

    return jsonify(
        success=True,
        data=rows,
        pagination={'total': total, 'page': page, 'limit': limit, 'pages': math.ceil(total / limit) if limit else 0}
    )


@enquiries_bp.route('/<int:id>')
@require_auth
def get_enquiry(id):
    db = get_db()
    with db.cursor() as cur:
        cur.execute(
            """SELECT e.*, c.name as customer_name, c.contact as customer_contact, c.email as customer_email, b.name as branch_name
               FROM enquiries e LEFT JOIN customers c ON e.customer_id = c.id LEFT JOIN branches b ON e.branch_id = b.id
               WHERE e.id = %s AND e.deleted_at IS NULL""",
            (id,)
        )
        row = cur.fetchone()
    if not row:
        return jsonify(success=False, message='Enquiry not found'), 404
    return jsonify(success=True, data=row)


@enquiries_bp.route('/', methods=['POST'])
@require_auth
def create_enquiry():
    data = sanitize_input(request.get_json() or {})
    customer_id = data.get('customer_id')
    if not customer_id and (data.get('name') and data.get('contact')):
        db = get_db()
        with db.cursor() as cur:
            cur.execute(
                'INSERT INTO customers (name, contact, email) VALUES (%s, %s, %s)',
                (data.get('name'), data.get('contact'), data.get('email') or None)
            )
            customer_id = cur.lastrowid
    if not customer_id:
        return jsonify(success=False, message='Customer information is required'), 400

    branch_id = data.get('branch_id') or session.get('user_branch_id')
    db = get_db()
    with db.cursor() as cur:
        cur.execute(
            'INSERT INTO enquiries (customer_id, type, status, notes, branch_id) VALUES (%s, %s, %s, %s, %s)',
            (customer_id, data.get('type') or 'Group Tour', 'New', data.get('notes') or '', branch_id)
        )
        new_id = cur.lastrowid
    return jsonify(success=True, message='Enquiry created successfully', id=new_id)


@enquiries_bp.route('/<int:id>/convert', methods=['POST'])
@require_auth
def convert_enquiry(id):
    data = sanitize_input(request.get_json() or {})
    db = get_db()
    with db.cursor() as cur:
        cur.execute('SELECT * FROM enquiries WHERE id = %s AND deleted_at IS NULL', (id,))
        enquiry = cur.fetchone()
    if not enquiry:
        return jsonify(success=False, message='Enquiry not found'), 404

    with db.cursor() as cur:
        cur.execute(
            """INSERT INTO queries (customer_id, stage, priority, nature, source, assigned_to, branch_id, notes)
               VALUES (%s, %s, %s, %s, %s, %s, %s, %s)""",
            (
                enquiry['customer_id'], 'New', data.get('priority') or 'Medium', data.get('nature') or 'Domestic',
                'Enquiry Conversion', data.get('assigned_to') or None, enquiry['branch_id'],
                f"Converted from enquiry. {enquiry.get('notes') or ''}"
            )
        )
        query_id = cur.lastrowid
        cur.execute('UPDATE enquiries SET status = %s, updated_at = NOW() WHERE id = %s', ('Converted', id))
    return jsonify(success=True, message='Enquiry converted to query successfully', queryId=query_id)


@enquiries_bp.route('/<int:id>', methods=['PUT'])
@require_auth
def update_enquiry(id):
    data = sanitize_input(request.get_json() or {})
    db = get_db()
    with db.cursor() as cur:
        cur.execute(
            'UPDATE enquiries SET type=%s, status=%s, notes=%s, updated_at=NOW() WHERE id=%s AND deleted_at IS NULL',
            (data.get('type'), data.get('status'), data.get('notes') or '', id)
        )
    return jsonify(success=True, message='Enquiry updated successfully')


@enquiries_bp.route('/<int:id>', methods=['DELETE'])
@require_auth
def delete_enquiry(id):
    db = get_db()
    with db.cursor() as cur:
        cur.execute('UPDATE enquiries SET deleted_at = NOW() WHERE id = %s', (id,))
    return jsonify(success=True, message='Enquiry deleted successfully')
