"""认证路由 — 注册/登录"""
import hashlib, datetime
from flask import Blueprint, request, jsonify
from services.data_service import find_one, insert, upsert, read

auth_bp = Blueprint('auth', __name__)

def hash_pw(pw):
    return hashlib.md5(pw.encode()).hexdigest()

@auth_bp.route('/register', methods=['POST'])
def register():
    data = request.json
    username = data.get('username', '').strip()
    password = data.get('password', '')
    if not username or not password:
        return jsonify({'error': '用户名和密码不能为空'}), 400
    if len(username) < 2 or len(username) > 16:
        return jsonify({'error': '用户名需2-16个字符'}), 400
    if find_one('users', 'username', username):
        return jsonify({'error': '用户名已存在'}), 409
    users = read('users', [])
    new_id = max([u.get('id',0) for u in users], default=0) + 1
    user = {
        'id': new_id, 'username': username, 'password': hash_pw(password),
        'nickname': username, 'level': 1, 'exp': 0, 'coins': 50, 'gems': 5,
        'title': '见习学徒', 'achievements': [], 'boss_defeated': [],
        'shop_owned': [], 'created_at': datetime.date.today().isoformat()
    }
    insert('users', user)
    return jsonify({'message': '注册成功', 'user': _safe(user)}), 201

@auth_bp.route('/login', methods=['POST'])
def login():
    data = request.json
    username = data.get('username', '').strip()
    password = data.get('password', '')
    user = find_one('users', 'username', username)
    if not user or user.get('password') != hash_pw(password):
        return jsonify({'error': '用户名或密码错误'}), 401
    return jsonify({'message': '登录成功', 'user': _safe(user)})

def _safe(user):
    """返回不含密码的用户数据"""
    return {k: v for k, v in user.items() if k != 'password'}
