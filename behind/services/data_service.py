"""
JSON 文件数据服务 — 模拟数据库读写
后续替换为真实数据库时只需修改此文件
"""
import json, os, threading

DATA_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), 'data')
_lock = threading.Lock()

def _path(name):
    return os.path.join(DATA_DIR, f'{name}.json')

def read(name, default=None):
    """读取JSON文件，返回数据"""
    path = _path(name)
    if not os.path.exists(path):
        return default if default is not None else []
    with _lock, open(path, 'r', encoding='utf-8') as f:
        return json.load(f)

def write(name, data):
    """写入JSON文件"""
    with _lock, open(_path(name), 'w', encoding='utf-8') as f:
        json.dump(data, f, ensure_ascii=False, indent=2)

def find_one(collection, key, value):
    """在集合中查找第一条匹配记录"""
    items = read(collection, [])
    for item in items:
        if item.get(key) == value:
            return item
    return None

def find_all(collection, key=None, value=None):
    """查找全部匹配记录"""
    items = read(collection, [])
    if key is None:
        return items
    return [it for it in items if it.get(key) == value]

def insert(collection, record):
    """插入一条记录"""
    items = read(collection, [])
    items.append(record)
    write(collection, items)

def update(collection, key, value, updates):
    """更新匹配的第一条记录"""
    items = read(collection, [])
    for it in items:
        if it.get(key) == value:
            it.update(updates)
            write(collection, items)
            return it
    return None

def upsert(collection, key, value, record):
    """存在则更新，不存在则插入"""
    existing = find_one(collection, key, value)
    if existing:
        update(collection, key, value, record)
    else:
        insert(collection, record)
