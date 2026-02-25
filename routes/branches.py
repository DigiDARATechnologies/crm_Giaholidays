"""Branches (Office Management) API routes."""
from flask import Blueprint, request, session, jsonify
from utils.db import get_db
from utils.security import sanitize_input
from decorators import require_auth, require_role

branches_bp = Blueprint('branches', __name__)


@branches_bp.route('/')
@require_auth
def list_branches():
    db = get_db()
    with db.cursor() as cur:
        cur.execute(
            """SELECT b.*,
                COUNT(DISTINCT u.id) as staff_count,
                COUNT(DISTINCT q.id) as queries_count
                FROM branches b
                LEFT JOIN users u ON u.branch_id = b.id AND u.deleted_at IS NULL
                LEFT JOIN queries q ON q.branch_id = b.id AND q.deleted_at IS NULL
                WHERE b.deleted_at IS NULL GROUP BY b.id ORDER BY b.name"""
        )
        rows = cur.fetchall()
    return jsonify(success=True, data=rows)


@branches_bp.route('/<int:id>')
@require_auth
def get_branch(id):
    db = get_db()
    with db.cursor() as cur:
        cur.execute('SELECT * FROM branches WHERE id = %s AND deleted_at IS NULL', (id,))
        row = cur.fetchone()
    if not row:
        return jsonify(success=False, message='Branch not found'), 404
    return jsonify(success=True, data=row)


@branches_bp.route('/', methods=['POST'])
@require_auth
@require_role('admin')
def create_branch():
    data = sanitize_input(request.get_json() or {})
    if not all([data.get('name'), data.get('address'), data.get('phone')]):
        return jsonify(success=False, message='Name, address, and phone are required'), 400
    db = get_db()
    with db.cursor() as cur:
        cur.execute(
            'INSERT INTO branches (name, address, city, state, pincode, phone, email) VALUES (%s, %s, %s, %s, %s, %s, %s)',
            (data['name'], data['address'], data.get('city') or None, data.get('state') or None, data.get('pincode') or None, data['phone'], data.get('email') or None)
        )
        new_id = cur.lastrowid
    return jsonify(success=True, message='Branch created successfully', id=new_id)


@branches_bp.route('/<int:id>', methods=['PUT'])
@require_auth
@require_role('admin')
def update_branch(id):
    data = sanitize_input(request.get_json() or {})
    db = get_db()
    with db.cursor() as cur:
        cur.execute(
            'UPDATE branches SET name=%s, address=%s, city=%s, state=%s, pincode=%s, phone=%s, email=%s, updated_at=NOW() WHERE id=%s AND deleted_at IS NULL',
            (data.get('name'), data.get('address'), data.get('city') or None, data.get('state') or None, data.get('pincode') or None, data.get('phone'), data.get('email') or None, id)
        )
    return jsonify(success=True, message='Branch updated successfully')


@branches_bp.route('/<int:id>', methods=['DELETE'])
@require_auth
@require_role('admin')
def delete_branch(id):
    db = get_db()
    with db.cursor() as cur:
        cur.execute('SELECT COUNT(*) as count FROM users WHERE branch_id = %s AND deleted_at IS NULL', (id,))
        if cur.fetchone()['count'] > 0:
            return jsonify(success=False, message='Cannot delete branch with active users'), 400
        cur.execute('UPDATE branches SET deleted_at = NOW() WHERE id = %s', (id,))
    return jsonify(success=True, message='Branch deleted successfully')
