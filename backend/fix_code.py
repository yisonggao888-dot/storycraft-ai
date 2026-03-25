# 读取文件
with open('main.py', 'r', encoding='utf-8') as f:
    lines = f.readlines()

# 找到第581行到638行的 try-except 块并替换
# 我们要保留 1-580行，替换 581-638行，保留 639行以后

new_code = '''    result = await call_deepseek(prompt)
    
    # 提取JSON部分
    import re
    # 尝试提取 ```json ... ``` 代码块
    code_block_match = re.search(r'```(?:json)?\\s*(\\{.*?)\\s*```', result, re.DOTALL)
    if code_block_match:
        json_str = code_block_match.group(1)
    else:
        # 尝试直接匹配 JSON 对象
        json_match = re.search(r'\\{.*\\}', result, re.DOTALL)
        if json_match:
            json_str = json_match.group()
        else:
            json_str = result
    
    try:
        outline_data = json.loads(json_str)
    except json.JSONDecodeError as je:
        raise HTTPException(status_code=500, detail=f"AI 返回的数据格式错误: {str(je)}")
    
    from datetime import datetime
    return {
        "title": outline_data.get("title", request.title),
        "world_setting": outline_data.get("world_setting", {}),
        "characters": outline_data.get("characters", []),
        "structure": outline_data.get("structure", {}),
        "rhythm_table": outline_data.get("rhythm_table", []),
        "generated_at": datetime.now().isoformat()
    }

'''

# 第581行对应索引580 (0-indexed)
# 第638行对应索引637
# 第639行 (@app.post) 对应索引638

new_lines = lines[:580] + [new_code] + lines[638:]

with open('main.py', 'w', encoding='utf-8') as f:
    f.writelines(new_lines)

print('Fixed!')
