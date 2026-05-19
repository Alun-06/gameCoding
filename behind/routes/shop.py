"""商店路由"""
from flask import Blueprint, request, jsonify
from services.data_service import read, find_one, update

shop_bp = Blueprint('shop', __name__)

@shop_bp.route('/items', methods=['GET'])
def get_items():
    items = read('shop_items', [])
    return jsonify({'items': items})

@shop_bp.route('/buy', methods=['POST'])
def buy_item():
    data = request.json
    uid = data.get('user_id')
    item_id = data.get('item_id')
    user = find_one('users', 'id', uid)
    if not user:
        return jsonify({'error': '用户不存在'}), 404
    item = next((i for i in read('shop_items', []) if i['id'] == item_id), None)
    if not item:
        return jsonify({'error': '商品不存在'}), 404
    owned = user.get('shop_owned', [])
    if item_id in owned:
        return jsonify({'error': '已拥有此物品'}), 400
    if user.get('coins', 0) < item.get('price_coin', 0):
        return jsonify({'error': '金币不足'}), 400
    if user.get('gems', 0) < item.get('price_gem', 0):
        return jsonify({'error': '宝石不足'}), 400
    # 扣款
    updates = {
        'coins': user['coins'] - item['price_coin'],
        'gems': user['gems'] - item['price_gem'],
        'shop_owned': owned + [item_id],
    }
    update('users', 'id', uid, updates)
    return jsonify({'message': f'成功购买{item["name"]}！', 'user': find_one('users','id',uid)})
