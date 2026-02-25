"""Shift details API routes."""
from flask import Blueprint, request, session, jsonify
from utils.db import get_db
from utils.security import sanitize_input
from decorators import require_auth, require_role

shifts_bp = Blueprint('shifts', __name__)


@shifts_bp.route('/')
@require_auth
def list_shifts():
    branch_id = request.args.get('branch_id')
    where = 's.deleted_at IS NULL'
    params = []
    if branch_id:
        where += ' AND s.branch_id = %s'
        params.append(branch_id)

    db = get_db()
    with db.cursor() as cur:
        cur.execute(
            f"""SELECT s.*, b.name as branch_name, COUNT(DISTINCT u.id) as assigned_staff_count
                FROM shifts s LEFT JOIN branches b ON s.branch_id = b.id
                LEFT JOIN users u ON u.shift_id = s.id AND u.deleted_at IS NULL
                WHERE {where} GROUP BY s.id ORDER BY s.branch_id, s.start_time""",
            params
        )
        rows = cur.fetchall()
    return jsonify(success=True, data=rows)


@shifts_bp.route('/<int:id>')
@require_auth
def get_shift(id):
    db = get_db()
    with db.cursor() as cur:
        cur.execute(
            'SELECT s.*, b.name as branch_name FROM shifts s LEFT JOIN branches b ON s.branch_id = b.id WHERE s.id = %s AND s.deleted_at IS NULL',
            (id,)
        )
        shift = cur.fetchone()
    if not shift:
        return jsonify(success=False, message='Shift not found'), 404
    with db.cursor() as cur:
        cur.execute(
            'SELECT u.id, u.name, u.email, u.phone FROM users u WHERE u.shift_id = %s AND u.deleted_at IS NULL',
            (id,)
        )
        staff = cur.fetchall()
    shift['assigned_staff'] = staff
    return jsonify(success=True, data=shift)


@shifts_bp.route('/', methods=['POST'])
@require_auth
@require_role('admin')
def create_shift():
    data = sanitize_input(request.get_json() or {})
    if not all([data.get('branch_id'), data.get('name'), data.get('start_time'), data.get('end_time')]):
        return jsonify(success=False, message='Branch, name, start time, and end time are required'), 400
    db = get_db()
    with db.cursor() as cur:
        cur.execute(
            'INSERT INTO shifts (branch_id, name, start_time, end_time, description) VALUES (%s, %s, %s, %s, %s)',
            (data['branch_id'], data['name'], data['start_time'], data['end_time'], data.get('description') or None)
        )
        new_id = cur.lastrowid
    return jsonify(success=True, message='Shift created successfully', id=new_id)


@shifts_bp.route('/<int:id>', methods=['PUT'])
@require_auth
@require_role('admin')
def update_shift(id):
    data = sanitize_input(request.get_json() or {})
    db = get_db()
    with db.cursor() as cur:
        cur.execute(
            'UPDATE shifts SET branch_id=%s, name=%s, start_time=%s, end_time=%s, description=%s, updated_at=NOW() WHERE id=%s AND deleted_at IS NULL',
            (data.get('branch_id'), data.get('name'), data.get('start_time'), data.get('end_time'), data.get('description') or None, id)
        )
    return jsonify(success=True, message='Shift updated successfully')


@shifts_bp.route('/<int:id>', methods=['DELETE'])
@require_auth
@require_role('admin')
def delete_shift(id):
    db = get_db()
    with db.cursor() as cur:
        cur.execute('SELECT COUNT(*) as count FROM users WHERE shift_id = %s AND deleted_at IS NULL', (id,))
        if cur.fetchone()['count'] > 0:
            return jsonify(success=False, message='Cannot delete shift with assigned staff'), 400
        cur.execute('UPDATE shifts SET deleted_at = NOW() WHERE id = %s', (id,))
    return jsonify(success=True, message='Shift deleted successfully')


@shifts_bp.route('/<int:id>/assign', methods=['POST'])
@require_auth
@require_role('admin')
def assign_shift(id):
    data = request.get_json() or {}
    user_id = data.get('user_id')
    if not user_id:
        return jsonify(success=False, message='User ID is required'), 400
    db = get_db()
    with db.cursor() as cur:
        cur.execute('SELECT branch_id FROM shifts WHERE id = %s AND deleted_at IS NULL', (id,))
        shift = cur.fetchone()
        if not shift:
            return jsonify(success=False, message='Shift not found'), 404
        cur.execute('SELECT branch_id FROM users WHERE id = %s AND deleted_at IS NULL', (user_id,))
        user = cur.fetchone()
        if not user:
            return jsonify(success=False, message='User not found'), 404
        if user['branch_id'] != shift['branch_id']:
            return jsonify(success=False, message='User must belong to the same branch as shift'), 400
        cur.execute('UPDATE users SET shift_id = %s, updated_at = NOW() WHERE id = %s', (id, user_id))
    return jsonify(success=True, message='Shift assigned successfully')


@shifts_bp.route('/<int:id>/assign/<int:user_id>', methods=['DELETE'])
@require_auth
@require_role('admin')
def unassign_shift(id, user_id):
    db = get_db()
    with db.cursor() as cur:
        cur.execute('UPDATE users SET shift_id = NULL, updated_at = NOW() WHERE id = %s AND shift_id = %s', (user_id, id))
    return jsonify(success=True, message='Shift assignment removed successfully')
