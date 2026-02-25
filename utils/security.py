"""Security utilities: password hashing, sanitization, validation."""
import bcrypt
import re


def hash_password(password: str) -> str:
    """Hash password using bcrypt."""
    return bcrypt.hashpw(password.encode('utf-8'), bcrypt.gensalt(rounds=12)).decode('utf-8')


def verify_password(password: str, password_hash: str) -> bool:
    """Verify password against hash."""
    if not password or not password_hash:
        return False
    return bcrypt.checkpw(password.encode('utf-8'), password_hash.encode('utf-8'))


def sanitize_input(data):
    """Sanitize input to reduce XSS risk."""
    if isinstance(data, str):
        return data.strip().replace('<', '').replace('>', '')
    if isinstance(data, list):
        return [sanitize_input(item) for item in data]
    if isinstance(data, dict):
        return {k: sanitize_input(v) for k, v in data.items()}
    return data


def validate_email(email: str) -> bool:
    """Validate email format."""
    return bool(re.match(r'^[^\s@]+@[^\s@]+\.[^\s@]+$', email or ''))


def validate_phone(phone: str) -> bool:
    """Validate 10-digit phone."""
    return bool(re.match(r'^[0-9]{10}$', (phone or '').strip()))
