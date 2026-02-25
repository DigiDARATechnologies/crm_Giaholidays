"""Leave & Permissions API routes."""
import math
from flask import Blueprint, request, session, jsonify
from utils.db import get_db
from utils.security import sanitize_input
from decorators import require_auth, require_role

leave_bp = Blueprint('leave', __name__)


@leave_bp.route('/my')
@require_auth
def my_leave():
    user_id = session['user_id']
    db = get_db()
    with db.cursor() as cur:
        cur.execute(
            """SELECT l.*, u.name as requested_by_name, a.name as approved_by_name
               FROM leave_requests l LEFT JOIN users u ON l.user_id = u.id LEFT JOIN users a ON l.approved_by = a.id
               WHERE l.user_id = %s AND l.deleted_at IS NULL ORDER BY l.created_at DESC""",
            (user_id,)
        )
        rows = cur.fetchall()
    return jsonify(success=True, data=rows)


@leave_bp.route('/')
@require_auth
@require_role('admin')
def list_leave():
    status = request.args.get('status')
    user_id = request.args.get('user_id')
    page = int(request.args.get('page', 1))
    limit = int(request.args.get('limit', 20))

    where = ['l.deleted_at IS NULL']
    params = []
    if status:
        where.append('l.status = %s')
        params.append(status)
    if user_id:
        where.append('l.user_id = %s')
        params.append(user_id)
    where_clause = ' AND '.join(where)

    db = get_db()
    with db.cursor() as cur:
        cur.execute(f'SELECT COUNT(*) as total FROM leave_requests l WHERE {where_clause}', params)
        total = cur.fetchone()['total']
        cur.execute(
            f"""SELECT l.*, u.name as requested_by_name, u.email as requested_by_email, b.name as branch_name, a.name as approved_by_name
                FROM leave_requests l LEFT JOIN users u ON l.user_id = u.id LEFT JOIN branches b ON u.branch_id = b.id
                LEFT JOIN users a ON l.approved_by = a.id WHERE {where_clause}
                ORDER BY l.created_at DESC LIMIT %s OFFSET %s""",
            params + [limit, (page - 1) * limit]
        )
        rows = cur.fetchall()

    return jsonify(
        success=True,
        data=rows,
        pagination={'total': total, 'page': page, 'limit': limit, 'pages': math.ceil(total / limit) if limit else 0}
    )


@leave_bp.route('/<int:id>')
@require_auth
def get_leave(id):
    user_id = session['user_id']
    role = session.get('user_role')
    where = 'l.id = %s AND l.deleted_at IS NULL'
    params = [id]
    if role != 'admin':
        where += ' AND l.user_id = %s'
        params.append(user_id)

    db = get_db()
    with db.cursor() as cur:
        cur.execute(
            f"""SELECT l.*, u.name as requested_by_name, u.email as requested_by_email, b.name as branch_name, a.name as approved_by_name
                FROM leave_requests l LEFT JOIN users u ON l.user_id = u.id LEFT JOIN branches b ON u.branch_id = b.id
                LEFT JOIN users a ON l.approved_by = a.id WHERE {where}""",
            params
        )
        row = cur.fetchone()
    if not row:
        return jsonify(success=False, message='Leave request not found'), 404
    return jsonify(success=True, data=row)


@leave_bp.route('/', methods=['POST'])
@require_auth
def create_leave():
    data = sanitize_input(request.get_json() or {})
    if not all([data.get('type'), data.get('from_date'), data.get('to_date'), data.get('reason')]):
        return jsonify(success=False, message='All fields are required'), 400
    if data['to_date'] < data['from_date']:
        return jsonify(success=False, message='To date must be after from date'), 400

    db = get_db()
    with db.cursor() as cur:
        cur.execute(
            'INSERT INTO leave_requests (user_id, type, reason, from_date, to_date, status) VALUES (%s, %s, %s, %s, %s, %s)',
            (session['user_id'], data['type'], data['reason'], data['from_date'], data['to_date'], 'Pending')
        )
        new_id = cur.lastrowid
    return jsonify(success=True, message='Leave request submitted successfully', id=new_id)


@leave_bp.route('/<int:id>/status', methods=['PATCH'])
@require_auth
@require_role('admin')
def update_leave_status(id):
    data = request.get_json() or {}
    status = data.get('status')
    if status not in ('Approved', 'Rejected'):
        return jsonify(success=False, message='Invalid status'), 400
    db = get_db()
    with db.cursor() as cur:
        cur.execute(
            'UPDATE leave_requests SET status = %s, approved_by = %s, admin_notes = %s, updated_at = NOW() WHERE id = %s AND deleted_at IS NULL',
            (status, session['user_id'], data.get('admin_notes') or None, id)
        )
    return jsonify(success=True, message=f'Leave request {status.lower()} successfully')


@leave_bp.route('/<int:id>', methods=['PUT'])
@require_auth
def update_leave(id):
    data = sanitize_input(request.get_json() or {})
    user_id = session['user_id']
    db = get_db()
    with db.cursor() as cur:
        cur.execute('SELECT * FROM leave_requests WHERE id = %s AND user_id = %s AND deleted_at IS NULL', (id, user_id))
        row = cur.fetchone()
    if not row:
        return jsonify(success=False, message='Leave request not found'), 404
    if row['status'] != 'Pending':
        return jsonify(success=False, message='Cannot update non-pending leave request'), 400
    with db.cursor() as cur:
        cur.execute(
            'UPDATE leave_requests SET type=%s, reason=%s, from_date=%s, to_date=%s, updated_at=NOW() WHERE id=%s',
            (data.get('type'), data.get('reason'), data.get('from_date'), data.get('to_date'), id)
        )
    return jsonify(success=True, message='Leave request updated successfully')


@leave_bp.route('/<int:id>', methods=['DELETE'])
@require_auth
def delete_leave(id):
    user_id = session['user_id']
    role = session.get('user_role')
    where = 'id = %s AND deleted_at IS NULL'
    params = [id]
    if role != 'admin':
        where += ' AND user_id = %s AND status = %s'
        params.extend([user_id, 'Pending'])

    db = get_db()
    with db.cursor() as cur:
        cur.execute(f'UPDATE leave_requests SET deleted_at = NOW() WHERE {where}', params)
    return jsonify(success=True, message='Leave request deleted successfully')
