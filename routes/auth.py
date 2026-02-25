"""Authentication API routes."""
from flask import Blueprint, request, session, jsonify
from utils.db import get_db
from utils.security import verify_password
from decorators import require_auth

auth_bp = Blueprint('auth', __name__)


@auth_bp.route('/login', methods=['POST'])
def login():
    data = request.get_json() or {}
    email = (data.get('email') or '').strip()
    password = data.get('password') or ''

    if not email or not password:
        return jsonify(success=False, message='Email and password are required')

    db = get_db()
    with db.cursor() as cur:
        cur.execute(
            'SELECT id, name, email, password, role, branch_id, status FROM users WHERE email = %s AND status = %s',
            (email, 'active')
        )
        user = cur.fetchone()

    if not user:
        return jsonify(success=False, message='Invalid email or password')

    if not verify_password(password, user['password']):
        return jsonify(success=False, message='Invalid email or password')

    session['user_id'] = user['id']
    session['user_name'] = user['name']
    session['user_email'] = user['email']
    session['user_role'] = user['role']
    session['user_branch_id'] = user['branch_id']
    session.permanent = True

    return jsonify(
        success=True,
        message='Login successful',
        user={
            'id': user['id'],
            'name': user['name'],
            'email': user['email'],
            'role': user['role'],
            'branchId': user['branch_id'],
        }
    )


@auth_bp.route('/logout', methods=['POST'])
@require_auth
def logout():
    session.clear()
    return jsonify(success=True, message='Logged out successfully')


@auth_bp.route('/check')
@require_auth
def check():
    return jsonify(
        success=True,
        user={
            'id': session.get('user_id'),
            'name': session.get('user_name'),
            'email': session.get('user_email'),
            'role': session.get('user_role'),
            'branchId': session.get('user_branch_id'),
        }
    )
