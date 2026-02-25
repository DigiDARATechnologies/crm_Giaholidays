"""Auth decorators for Flask routes."""
from functools import wraps
from flask import session, jsonify


def require_auth(f):
    """Require authenticated user."""
    @wraps(f)
    def decorated(*args, **kwargs):
        if not session.get('user_id'):
            return jsonify(success=False, message='Unauthorized'), 401
        return f(*args, **kwargs)
    return decorated


def require_role(role):
    """Require specific role (or admin)."""
    def decorator(f):
        @wraps(f)
        def decorated(*args, **kwargs):
            if not session.get('user_id'):
                return jsonify(success=False, message='Unauthorized'), 401
            r = session.get('user_role')
            if r != role and r != 'admin':
                return jsonify(success=False, message='Forbidden'), 403
            return f(*args, **kwargs)
        return decorated
    return decorator
