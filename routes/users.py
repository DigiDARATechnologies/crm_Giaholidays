"""Users management API routes."""
import math
from flask import Blueprint, request, session, jsonify
from utils.db import get_db
from utils.security import sanitize_input, hash_password, validate_email
from decorators import require_auth, require_role

users_bp = Blueprint('users', __name__)


@users_bp.route('/')
@require_auth
@require_role('admin')
def list_users():
    branch = request.args.get('branch')
    status = request.args.get('status')
    page = int(request.args.get('page', 1))
    limit = int(request.args.get('limit', 10))

    where = ['u.deleted_at IS NULL']
    params = []
    if branch:
        where.append('u.branch_id = %s')
        params.append(branch)
    if status:
        where.append('u.status = %s')
        params.append(status)
    where_clause = ' AND '.join(where)

    db = get_db()
    with db.cursor() as cur:
        cur.execute(f'SELECT COUNT(*) as total FROM users u WHERE {where_clause}', params)
        total = cur.fetchone()['total']
        cur.execute(
            f"""SELECT u.id, u.name, u.email, u.role, u.phone, u.status, u.created_at, b.name as branch_name
                FROM users u LEFT JOIN branches b ON u.branch_id = b.id WHERE {where_clause}
                ORDER BY u.created_at DESC LIMIT %s OFFSET %s""",
            params + [limit, (page - 1) * limit]
        )
        rows = cur.fetchall()

    return jsonify(
        success=True,
        data=rows,
        pagination={'total': total, 'page': page, 'limit': limit, 'pages': math.ceil(total / limit) if limit else 0}
    )


@users_bp.route('/<int:id>')
@require_auth
@require_role('admin')
def get_user(id):
    db = get_db()
    with db.cursor() as cur:
        cur.execute(
            'SELECT u.*, b.name as branch_name FROM users u LEFT JOIN branches b ON u.branch_id = b.id WHERE u.id = %s AND u.deleted_at IS NULL',
            (id,)
        )
        user = cur.fetchone()
    if not user:
        return jsonify(success=False, message='User not found'), 404
    user.pop('password', None)
    return jsonify(success=True, data=user)


@users_bp.route('/', methods=['POST'])
@require_auth
@require_role('admin')
def create_user():
    data = sanitize_input(request.get_json() or {})
    if not data.get('name') or not data.get('email') or not data.get('password'):
        return jsonify(success=False, message='Name, email, and password are required'), 400
    if not validate_email(data.get('email')):
        return jsonify(success=False, message='Invalid email format'), 400

    db = get_db()
    with db.cursor() as cur:
        cur.execute('SELECT id FROM users WHERE email = %s', (data['email'],))
        if cur.fetchone():
            return jsonify(success=False, message='Email already exists'), 400
        pw = hash_password(data['password'])
        cur.execute(
            'INSERT INTO users (name, email, password, role, branch_id, phone, status) VALUES (%s, %s, %s, %s, %s, %s, %s)',
            (data['name'], data['email'], pw, data.get('role') or 'staff', data.get('branch_id') or None, data.get('phone') or None, data.get('status') or 'active')
        )
        new_id = cur.lastrowid
    return jsonify(success=True, message='User created successfully', id=new_id)


@users_bp.route('/<int:id>', methods=['PUT'])
@require_auth
@require_role('admin')
def update_user(id):
    data = sanitize_input(request.get_json() or {})
    if data.get('email') and not validate_email(data['email']):
        return jsonify(success=False, message='Invalid email format'), 400

    updates = []
    params = []
    for k in ('name', 'email', 'role', 'phone', 'status'):
        if k in data:
            updates.append(f'{k} = %s')
            params.append(data[k])
    if data.get('branch_id') is not None:
        updates.append('branch_id = %s')
        params.append(data['branch_id'] or None)
    if data.get('password'):
        updates.append('password = %s')
        params.append(hash_password(data['password']))
    if not updates:
        return jsonify(success=False, message='No fields to update'), 400
    updates.append('updated_at = NOW()')
    params.append(id)

    db = get_db()
    with db.cursor() as cur:
        cur.execute(f'UPDATE users SET {", ".join(updates)} WHERE id = %s AND deleted_at IS NULL', params)
    return jsonify(success=True, message='User updated successfully')


@users_bp.route('/<int:id>', methods=['DELETE'])
@require_auth
@require_role('admin')
def delete_user(id):
    if int(id) == session.get('user_id'):
        return jsonify(success=False, message='Cannot delete your own account'), 400
    db = get_db()
    with db.cursor() as cur:
        cur.execute('UPDATE users SET deleted_at = NOW() WHERE id = %s', (id,))
    return jsonify(success=True, message='User deleted successfully')


@users_bp.route('/<int:id>/status', methods=['PATCH'])
@require_auth
@require_role('admin')
def set_status(id):
    data = request.get_json() or {}
    status = data.get('status')
    if status not in ('active', 'inactive'):
        return jsonify(success=False, message='Invalid status'), 400
    db = get_db()
    with db.cursor() as cur:
        cur.execute('UPDATE users SET status = %s, updated_at = NOW() WHERE id = %s', (status, id))
    return jsonify(success=True, message=f'User {status} successfully')
