from fastapi import FastAPI, HTTPException, Depends
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse, JSONResponse
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from pydantic import BaseModel
from typing import List, Optional, Literal
import os
from dotenv import load_dotenv
import httpx
import json
from datetime import datetime, timedelta
from io import BytesIO
import jwt
from passlib.context import CryptContext

# 自定义 JSONResponse 以支持中文
class CustomJSONResponse(JSONResponse):
    def render(self, content) -> bytes:
        return json.dumps(content, ensure_ascii=False, separators=(",", ":")).encode("utf-8")

try:
    from docx import Document
    from docx.shared import Pt, Inches, RGBColor
    from docx.enum.text import WD_ALIGN_PARAGRAPH
    DOCS_ENABLED = True
except ImportError:
    DOCS_ENABLED = False

load_dotenv()

# JWT配置
SECRET_KEY = os.getenv("SECRET_KEY", "your-secret-key-change-in-production")
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_DAYS = 7

# 密码加密
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
security = HTTPBearer()

app = FastAPI(title="StoryCraft AI API", version="0.1.0")

# CORS配置
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ============ 数据模型 ============

class OutlineRequest(BaseModel):
    genre: Literal["xuanhuan", "dushi", "chuanyue", "yule", "xitong", "xuanyi"]
    title: str
    summary: str
    platform: Literal["fanqie", "qidian", "qimao"]
    word_count: Literal["30w", "50w", "100w"]

class OutlineResponse(BaseModel):
    title: str
    world_setting: dict
    characters: List[dict]
    structure: dict
    rhythm_table: List[dict]
    generated_at: str

class Character(BaseModel):
    name: str
    role_type: Literal["protagonist", "antagonist", "supporting"]
    gender: Literal["male", "female", "other"]
    age: Optional[int] = None
    appearance: Optional[str] = None
    personality: Optional[str] = None
    background: Optional[str] = None
    motivation: Optional[str] = None
    arc: Optional[str] = None

class PlotBranchRequest(BaseModel):
    current_plot: str
    plot_point: str
    genre: str

class PlotBranchResponse(BaseModel):
    branches: List[dict]

# ============ 用户认证模型 ============

class UserRegister(BaseModel):
    username: str
    email: str
    password: str

class UserLogin(BaseModel):
    username: str
    password: str

class UserResponse(BaseModel):
    id: str
    username: str
    email: str
    created_at: str

class TokenResponse(BaseModel):
    access_token: str
    token_type: str
    user: UserResponse

class UserInDB(BaseModel):
    id: str
    username: str
    email: str
    hashed_password: str
    created_at: str

# ============ 用户认证工具函数 ============

# 内存用户存储（MVP阶段）
users_db: dict = {}

def verify_password(plain_password: str, hashed_password: str) -> bool:
    return pwd_context.verify(plain_password, hashed_password)

def get_password_hash(password: str) -> str:
    return pwd_context.hash(password)

def create_access_token(data: dict, expires_delta: Optional[timedelta] = None):
    to_encode = data.copy()
    if expires_delta:
        expire = datetime.utcnow() + expires_delta
    else:
        expire = datetime.utcnow() + timedelta(days=ACCESS_TOKEN_EXPIRE_DAYS)
    to_encode.update({"exp": expire})
    encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
    return encoded_jwt

def decode_token(token: str) -> Optional[dict]:
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        return payload
    except jwt.PyJWTError:
        return None

async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)):
    token = credentials.credentials
    payload = decode_token(token)
    if payload is None:
        raise HTTPException(
            status_code=401,
            detail="无效的认证令牌",
            headers={"WWW-Authenticate": "Bearer"},
        )
    user_id = payload.get("sub")
    if user_id is None or user_id not in users_db:
        raise HTTPException(
            status_code=401,
            detail="用户不存在",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return users_db[user_id]

# ============ 常量配置 ============

GENRE_TEMPLATES = {
    "xuanhuan": {
        "name": "玄幻修仙",
        "template": "废柴逆袭流",
        "core_rhythm": "受辱→得宝→打脸→升级",
        "tropes": ["灵根觉醒", "秘境探险", "宗门大比", "师徒情深", "仙魔大战"]
    },
    "dushi": {
        "name": "都市异能",
        "template": "扮猪吃虎流",
        "core_rhythm": "隐忍→爆发→震惊→再隐忍",
        "tropes": ["金手指觉醒", "校花倒追", "商业帝国", "古武传承", "神医现世"]
    },
    "chuanyue": {
        "name": "穿越重生",
        "template": "复仇虐渣流",
        "core_rhythm": "记忆→布局→反杀→圆满",
        "tropes": ["重生复仇", "嫡女逆袭", "宫斗权谋", "农女致富", "退婚流"]
    },
    "yule": {
        "name": "娱乐圈",
        "template": "顶流恋爱流",
        "core_rhythm": "误会→接触→真相→甜宠",
        "tropes": ["隐婚生子", "影帝追妻", "选秀出道", "黑红洗白", "双顶流"]
    },
    "xitong": {
        "name": "系统快穿",
        "template": "任务攻略流",
        "core_rhythm": "困境→系统→破局→收获",
        "tropes": ["系统绑定", "任务失败", "积分商城", "宿主逆袭", "反派攻略"]
    },
    "xuanyi": {
        "name": "悬疑推理",
        "template": "层层剥茧流",
        "core_rhythm": "案件→线索→反转→揭秘",
        "tropes": ["密室杀人", "不在场证明", "多重反转", "犯罪心理", "追凶多年"]
    }
}

PLATFORM_STYLES = {
    "fanqie": {
        "name": "番茄小说",
        "style": "快节奏、强爽点、短段落、对话多",
        "chapter_rhythm": "每章必须有钩子，前三章必须出金手指"
    },
    "qidian": {
        "name": "起点中文网",
        "style": "世界观宏大、设定严谨、节奏相对慢",
        "chapter_rhythm": "注重铺垫，可以接受10章铺垫"
    },
    "qimao": {
        "name": "七猫小说",
        "style": "甜宠文为主，虐点要甜，节奏中等",
        "chapter_rhythm": "甜虐交织，注重情感描写"
    }
}

WORD_COUNT_CHAPTERS = {
    "30w": {"total": 150, "act1": 30, "act2": 90, "act3": 30},
    "50w": {"total": 250, "act1": 50, "act2": 150, "act3": 50},
    "100w": {"total": 500, "act1": 100, "act2": 300, "act3": 100}
}

# ============ 本地大纲生成（备选方案） ============

def generate_outline_local(request, genre_info, platform_info, chapters):
    """当DeepSeek API失败时使用本地模板生成大纲"""
    act1 = chapters['act1']
    act2 = chapters['act2']
    act3 = chapters['act3']
    total = chapters['total']
    
    # 根据题材生成不同的世界观和角色
    genre_templates = {
        "xuanhuan": {
            "world": {"time_background": "修真世界，灵气复苏时代", "power_system": "炼气→筑基→金丹→元婴→化神→渡劫→大乘", "factions": "正道盟、魔道宗、中立散修联盟"},
            "characters": [
                {"name": "林尘", "role": "主角", "traits": "废柴出身，坚韧不屈，悟性极高", "goal": "逆天改命，成就无上大道"},
                {"name": "萧天绝", "role": "反派", "traits": "天才骄子，傲慢自负，嫉妒心强", "goal": "打压主角，维护自己天骄地位"},
                {"name": "苏青儿", "role": "女主", "traits": "温柔善良，天赋出众，对主角不离不弃", "goal": "与主角共同成长，携手问道"}
            ]
        },
        "dushi": {
            "world": {"time_background": "现代都市，灵气复苏", "power_system": "古武传承与现代科技结合", "factions": "隐世古武家族、地下势力、官方特勤组"},
            "characters": [
                {"name": "叶凡", "role": "主角", "traits": "表面平凡，实则身怀绝技，重情重义", "goal": "守护家人朋友，建立商业帝国"},
                {"name": "赵天龙", "role": "反派", "traits": "富二代，嚣张跋扈，目中无人", "goal": "打压主角，霸占主角女友"},
                {"name": "秦梦瑶", "role": "女主", "traits": "校花级别，聪慧独立，慧眼识英雄", "goal": "与主角共创辉煌"}
            ]
        },
        "chuanyue": {
            "world": {"time_background": "架空古代，类似于唐宋时期", "power_system": "皇权与世家大族博弈", "factions": "皇室、世家、江湖门派"},
            "characters": [
                {"name": "沈清歌", "role": "主角", "traits": "前世被陷害致死，重生归来，心狠手辣", "goal": "复仇雪恨，掌控自己命运"},
                {"name": "柳如烟", "role": "反派", "traits": "表面温婉，实则心机深沉，前世害死主角", "goal": "攀附权贵，不择手段上位"},
                {"name": "萧景琰", "role": "男主", "traits": "冷面王爷，权倾朝野，对主角情有独钟", "goal": "登基称帝，独宠主角一人"}
            ]
        },
        "yule": {
            "world": {"time_background": "现代娱乐圈", "power_system": "流量为王，资本操控", "factions": "顶流公司、独立工作室、狗仔媒体"},
            "characters": [
                {"name": "顾星辰", "role": "主角", "traits": "颜值与实力并存，性格直率，不卑不亢", "goal": "成为顶级演员，用作品说话"},
                {"name": "周慕白", "role": "男主", "traits": "影帝级演员，高冷禁欲，只对主角温柔", "goal": "追求主角，公开恋情"},
                {"name": "林婉儿", "role": "反派", "traits": "当红小花，表面甜美，实则处处针对主角", "goal": "打压主角，夺取资源"}
            ]
        },
        "xitong": {
            "world": {"time_background": "多元宇宙，无限流世界", "power_system": "系统赋予各种超能力", "factions": "系统宿主、原住民、其他穿越者"},
            "characters": [
                {"name": "陈默", "role": "主角", "traits": "普通人获得系统，机智冷静，善于利用规则", "goal": "完成任务，不断变强"},
                {"name": "系统007", "role": "辅助", "traits": "毒舌系统，经常发布奇葩任务", "goal": "帮助主角成长（顺便看戏）"},
                {"name": "黑化宿主", "role": "反派", "traits": "前期盟友，后期黑化", "goal": "吞噬其他宿主，成为最强"}
            ]
        },
        "xuanyi": {
            "world": {"time_background": "现代都市", "power_system": "刑侦技术与犯罪心理学", "factions": "警方专案组、犯罪集团、媒体舆论"},
            "characters": [
                {"name": "陆离", "role": "主角", "traits": "天才刑警，观察力敏锐，有心理创伤", "goal": "破获连环案件，找到杀害家人的真凶"},
                {"name": "林法医", "role": "配角", "traits": "专业冷静，是主角的得力助手", "goal": "用科学还原真相"},
                {"name": "X", "role": "反派", "traits": "高智商罪犯，作案手法完美，挑衅警方", "goal": "向主角复仇，证明自己是完美的"}
            ]
        }
    }
    
    template = genre_templates.get(request.genre, genre_templates["xuanhuan"])
    
    # 构建三幕式结构
    structure = {
        "act1": {
            "name": "第一幕（起）",
            "chapters": f"第1-{act1}章",
            "key_points": [
                f"第1章：黄金开篇 - {request.title}开局遭遇重大挫折",
                f"第3章：金手指出现 - 获得特殊能力/机缘",
                f"第10章：第一次打脸 - 小试牛刀，展现实力"
            ]
        },
        "act2": {
            "name": "第二幕（承）",
            "chapters": f"第{act1+1}-{act1+act2}章",
            "key_points": [
                f"第{act1+10}章：中点转折 - 重大危机/转折",
                f"第{act1+20}章：第一次大高潮 - 与主要反派正面冲突",
                "每10章设置一个中高潮，保持节奏紧凑"
            ]
        },
        "act3": {
            "name": "第三幕（转合）",
            "chapters": f"第{act1+act2+1}-{total}章",
            "key_points": [
                f"第{total-20}章：最终BOSS战 - 与最大反派决战",
                f"第{total-5}章：情感归宿 - 主角与重要角色的结局",
                f"第{total}章：收尾埋线 - 完美收官，可留续作伏笔"
            ]
        }
    }
    
    # 爽点节奏表
    rhythm_table = [
        {"chapters": "1-3", "emotion": "压抑/平静", "action": "铺垫世界观", "type": "积累情绪"},
        {"chapters": "4-6", "emotion": "希望", "action": "金手指觉醒", "type": "小高潮"},
        {"chapters": "7-10", "emotion": "释放", "action": "第一次打脸", "type": "中高潮"},
        {"chapters": "11-20", "emotion": "升级", "action": "快速成长", "type": "积累情绪"},
        {"chapters": "21-30", "emotion": "爆发", "action": "阶段性胜利", "type": "大高潮"}
    ]
    
    return {
        "title": request.title,
        "world_setting": template["world"],
        "characters": template["characters"],
        "structure": structure,
        "rhythm_table": rhythm_table
    }

# ============ Kimi (Moonshot) API ============

async def call_kimi(prompt: str) -> str:
    """调用 Kimi (Moonshot) API 生成内容"""
    api_key = os.getenv("KIMI_API_KEY")
    if not api_key:
        raise HTTPException(status_code=500, detail="KIMI_API_KEY not configured")
    
    try:
        async with httpx.AsyncClient() as client:
            response = await client.post(
                "https://api.moonshot.cn/v1/chat/completions",
                headers={
                    "Authorization": f"Bearer {api_key}",
                    "Content-Type": "application/json"
                },
                json={
                    "model": "moonshot-v1-8k",
                    "messages": [{"role": "user", "content": prompt}],
                    "temperature": 0.7,
                    "max_tokens": 4000
                },
                timeout=110.0
            )
            
            if response.status_code != 200:
                raise HTTPException(status_code=500, detail=f"Kimi API error {response.status_code}: {response.text}")
            
            result = response.json()
            if "choices" not in result or not result["choices"]:
                raise HTTPException(status_code=500, detail=f"Invalid API response: {result}")
            return result["choices"][0]["message"]["content"]
    except httpx.TimeoutException:
        raise HTTPException(status_code=504, detail="Kimi API timeout")
    except httpx.ConnectError as e:
        raise HTTPException(status_code=503, detail=f"Cannot connect to Kimi API: {str(e)}")
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"API call failed: {str(e)}")

# ============ DeepSeek API ============

async def call_deepseek(prompt: str) -> str:
    """调用DeepSeek API生成内容"""
    api_key = os.getenv("DEEPSEEK_API_KEY")
    if not api_key:
        raise HTTPException(status_code=500, detail="DEEPSEEK_API_KEY not configured")
    
    try:
        async with httpx.AsyncClient() as client:
            response = await client.post(
                "https://api.deepseek.com/v1/chat/completions",
                headers={
                    "Authorization": f"Bearer {api_key}",
                    "Content-Type": "application/json; charset=utf-8",
                    "Accept": "application/json; charset=utf-8",
                    "Accept-Charset": "utf-8"
                },
                json={
                    "model": "deepseek-chat",
                    "messages": [{"role": "user", "content": prompt}],
                    "temperature": 0.7,
                    "max_tokens": 4000
                },
                timeout=110.0
            )
            
            if response.status_code != 200:
                raise HTTPException(status_code=500, detail=f"DeepSeek API error {response.status_code}: {response.text}")
            
            # 确保使用 UTF-8 解码
            response.encoding = "utf-8"
            result = response.json()
            if "choices" not in result or not result["choices"]:
                raise HTTPException(status_code=500, detail=f"Invalid API response: {result}")
            
            content = result["choices"][0]["message"]["content"]
            # 如果内容是 bytes，解码为字符串
            if isinstance(content, bytes):
                content = content.decode("utf-8")
            return content
    except httpx.TimeoutException:
        raise HTTPException(status_code=504, detail="DeepSeek API timeout")
    except httpx.ConnectError as e:
        raise HTTPException(status_code=503, detail=f"Cannot connect to DeepSeek API: {str(e)}")
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"API call failed: {str(e)}")
    if not api_key:
        raise HTTPException(status_code=500, detail="DEEPSEEK_API_KEY not configured")
    
    try:
        async with httpx.AsyncClient() as client:
            response = await client.post(
                "https://api.deepseek.com/v1/chat/completions",
                headers={
                    "Authorization": f"Bearer {api_key}",
                    "Content-Type": "application/json"
                },
                json={
                    "model": "deepseek-chat",
                    "messages": [{"role": "user", "content": prompt}],
                    "temperature": 0.7,
                    "max_tokens": 4000
                },
                timeout=120.0
            )
            
            if response.status_code != 200:
                raise HTTPException(status_code=500, detail=f"DeepSeek API error {response.status_code}: {response.text}")
            
            # 确保响应正确编码
            response.encoding = 'utf-8'
            result = response.json()
            if "choices" not in result or not result["choices"]:
                raise HTTPException(status_code=500, detail=f"Invalid API response: {result}")
            content = result["choices"][0]["message"]["content"]
            # 确保内容是正确的 UTF-8 字符串
            if isinstance(content, bytes):
                content = content.decode('utf-8')
            return content
    except httpx.TimeoutException:
        raise HTTPException(status_code=504, detail="DeepSeek API timeout")
    except httpx.ConnectError as e:
        raise HTTPException(status_code=503, detail=f"Cannot connect to DeepSeek API: {str(e)}")
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"API call failed: {str(e)}")

# ============ API端点 ============

@app.get("/")
def root():
    return {"message": "StoryCraft AI API", "version": "0.1.0"}

@app.get("/api/genres")
def get_genres():
    """获取支持的题材类型"""
    return {
        "genres": [
            {"id": k, "name": v["name"], "template": v["template"]}
            for k, v in GENRE_TEMPLATES.items()
        ]
    }

@app.get("/api/platforms")
def get_platforms():
    """获取支持的平台"""
    return {
        "platforms": [
            {"id": k, "name": v["name"], "style": v["style"]}
            for k, v in PLATFORM_STYLES.items()
        ]
    }

@app.post("/api/outline/generate")
async def generate_outline(request: OutlineRequest):
    """生成小说大纲"""
    
    genre_info = GENRE_TEMPLATES[request.genre]
    platform_info = PLATFORM_STYLES[request.platform]
    chapters = WORD_COUNT_CHAPTERS[request.word_count]
    
    # 构建Prompt - 分两步处理：先用f-string处理变量，再用replace处理chapters
    act1 = chapters['act1']
    act2 = chapters['act2']
    act3 = chapters['act3']
    total = chapters['total']
    
    prompt = f"""你是一位资深网文编辑，精通各大平台的爆款套路。
请根据以下信息，生成一份完整的小说大纲：

【题材】：{genre_info['name']}（{genre_info['template']}）
【书名】：{request.title}
【核心梗】：{request.summary}
【目标平台】：{platform_info['name']}（{platform_info['style']}）
【预计字数】：{request.word_count}字（约{total}章）

要求：
1. 使用三幕式结构（起承转合）
2. 遵循"{genre_info['core_rhythm']}"的爽点节奏
3. 每10章设置一个中高潮，每30章设置一个大高潮
4. 第一章必须是"黄金开篇"，包含悬念钩子
5. 常用套路元素：{', '.join(genre_info['tropes'][:3])}
6. 符合{platform_info['name']}的风格：{platform_info['chapter_rhythm']}

请输出以下格式的JSON：
{{
    "title": "书名",
    "world_setting": {{
        "time_background": "时代背景",
        "power_system": "力量体系/世界观",
        "factions": "主要势力分布"
    }},
    "characters": [
        {{
            "name": "角色名",
            "role": "主角/反派/配角",
            "traits": "性格特征",
            "goal": "核心动机"
        }}
    ],
    "structure": {{
        "act1": {{
            "name": "第一幕（起）",
            "chapters": "第1-{{act1}}章",
            "key_points": [
                "第1章：黄金开篇 - 具体事件",
                "第3章：金手指出现",
                "第10章：第一次打脸/小高潮"
            ]
        }},
        "act2": {{
            "name": "第二幕（承）",
            "chapters": "第{{act1+1}}-{{act1+act2}}章",
            "key_points": [
                "中点转折",
                "每10章中高潮",
                "每30章大高潮"
            ]
        }},
        "act3": {{
            "name": "第三幕（转合）",
            "chapters": "第{{act1+act2+1}}-{{total}}章",
            "key_points": [
                "最终BOSS战",
                "情感归宿",
                "收尾埋线"
            ]
        }}
    }},
    "rhythm_table": [
        {{"chapters": "1-3", "emotion": "压抑/平静", "action": "铺垫", "type": "积累情绪"}},
        {{"chapters": "4-6", "emotion": "释放", "action": "反击", "type": "小高潮"}},
        {{"chapters": "7-10", "emotion": "升级", "action": "收获", "type": "中高潮"}}
    ]
}}

注意：
1. 必须输出有效的JSON格式
2. key_points必须具体到章节和事件
3. 爽点节奏要符合{genre_info['template']}的特点
"""
    # 使用replace替换章节数占位符
    prompt = prompt.replace('{{act1}}', str(act1)).replace('{{act2}}', str(act2)).replace('{{act3}}', str(act3)).replace('{{act1+1}}', str(act1+1)).replace('{{act1+act2}}', str(act1+act2)).replace('{{act1+act2+1}}', str(act1+act2+1))
    
    result = await call_deepseek(prompt)
    
    # 提取JSON部分
    import re
    # 尝试提取 ```json ... ``` 代码块
    code_block_match = re.search(r'```(?:json)?\s*(\{.*?)\s*```', result, re.DOTALL)
    if code_block_match:
        json_str = code_block_match.group(1)
    else:
        # 尝试直接匹配 JSON 对象
        json_match = re.search(r'\{.*\}', result, re.DOTALL)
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


@app.post("/api/plot/branches")
async def generate_plot_branches(request: PlotBranchRequest):
    """生成剧情分支推演"""
    
    prompt = f"""你是一位资深网文编辑，擅长剧情设计。

当前剧情：{request.current_plot}
剧情节点：{request.plot_point}
题材类型：{request.genre}

请推演3种不同的剧情发展方向，每种方案包含：
1. 剧情概述（50字以内）
2. 情绪走向（压抑/释放/反转）
3. 爽感值评估（1-5星）
4. 适合的风格标签
5. 风险提示（是否可能崩人设/崩逻辑）

请输出JSON格式：
{{
    "branches": [
        {{
            "name": "方案名称",
            "summary": "剧情概述",
            "emotion": "情绪走向",
            "satisfaction": 4,
            "style_tags": ["标签1", "标签2"],
            "risk": "风险提示"
        }}
    ]
}}
"""
    
    try:
        result = await call_deepseek(prompt)
        import re
        json_match = re.search(r'\{.*\}', result, re.DOTALL)
        if json_match:
            data = json.loads(json_match.group())
        else:
            data = json.loads(result)
        
        return PlotBranchResponse(branches=data.get("branches", []))
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Branch generation failed: {str(e)}")

# ============ 爆款拆解功能 ============

class BestsellerAnalysisRequest(BaseModel):
    book_title: str
    author: Optional[str] = None
    genre: Literal["xuanhuan", "dushi", "chuanyue", "yule", "xitong", "xuanyi"]
    platform: Literal["fanqie", "qidian", "qimao"]
    core_plot: str  # 用户描述的核心剧情
    sample_chapters: Optional[str] = None  # 样章内容（可选）

class BestsellerAnalysisResponse(BaseModel):
    book_title: str
    overall_rating: int  # 1-10分
    structure_template: dict  # 结构模板
    hook_points: List[dict]  # 钩子设计
    rhythm_pattern: dict  # 节奏模式
    character_archetypes: List[dict]  # 人设原型
    reusable_formula: str  # 可复用公式
    created_at: str

@app.post("/api/bestseller/analyze", response_model=BestsellerAnalysisResponse)
async def analyze_bestseller(request: BestsellerAnalysisRequest):
    """爆款作品拆解分析"""
    
    genre_info = GENRE_TEMPLATES[request.genre]
    platform_info = PLATFORM_STYLES[request.platform]
    
    prompt = f"""你是一位资深网文编辑，拥有10年从业经验，拆解过上千部爆款作品。
请对以下作品进行深度拆解分析：

【作品信息】
- 书名：{request.book_title}
- 作者：{request.author or '未知'}
- 题材：{genre_info['name']}（{genre_info['template']}）
- 平台：{platform_info['name']}
- 核心剧情：{request.core_plot}

【分析维度】
1. 整体评价（1-10分，从创意、节奏、人设、爽点四个维度评分）
2. 结构模板（三幕式结构的详细拆解）
3. 钩子设计（每章的悬念设置技巧）
4. 节奏模式（爽点分布、情绪曲线）
5. 人设原型（主角、反派、配角的人设套路）
6. 可复用公式（总结成可以直接套用的创作公式）

请输出以下格式的JSON：
{{
    "book_title": "书名",
    "overall_rating": 8,
    "structure_template": {{
        "act1": {{
            "chapters": "第1-30章",
            "core_task": "第一幕的核心任务",
            "key_hooks": ["第1章钩子", "第3章钩子", "第10章钩子"],
            "rhythm": "压抑→金手指→小高潮"
        }},
        "act2": {{
            "chapters": "第31-200章",
            "core_task": "第二幕的核心任务",
            "key_hooks": ["中点转折钩子", "每10章小高潮钩子"],
            "rhythm": "对抗→升级→大高潮"
        }},
        "act3": {{
            "chapters": "第201-300章",
            "core_task": "第三幕的核心任务",
            "key_hooks": ["最终BOSS钩子", "情感归宿钩子"],
            "rhythm": "决战→收尾→圆满"
        }}
    }},
    "hook_points": [
        {{
            "chapter": "第1章",
            "type": "悬念类型",
            "technique": "具体技巧",
            "effect": "产生的效果"
        }}
    ],
    "rhythm_pattern": {{
        "cycle": "压抑-爆发-升级",
        "small_climax_every": "每10章",
        "big_climax_every": "每30章",
        "emotion_curve": "情绪曲线描述"
    }},
    "character_archetypes": [
        {{
            "role": "主角/反派/配角",
            "name": "角色名",
            "archetype": "人设原型（如：废柴逆袭型、高冷霸总型）",
            "traits": "核心特征",
            "growth_arc": "成长弧线"
        }}
    ],
    "reusable_formula": "可复用的创作公式，用填空形式呈现"
}}

要求：
1. 分析要具体到可以落地执行
2. 提炼出可以直接套用的套路
3. 每个钩子都要有具体的技巧说明
"""
    
    try:
        result = await call_deepseek(prompt)
        
        # 提取JSON部分
        import re
        json_match = re.search(r'\{.*\}', result, re.DOTALL)
        if json_match:
            analysis_data = json.loads(json_match.group())
        else:
            analysis_data = json.loads(result)
        
        from datetime import datetime
        return BestsellerAnalysisResponse(
            book_title=analysis_data.get("book_title", request.book_title),
            overall_rating=analysis_data.get("overall_rating", 7),
            structure_template=analysis_data.get("structure_template", {}),
            hook_points=analysis_data.get("hook_points", []),
            rhythm_pattern=analysis_data.get("rhythm_pattern", {}),
            character_archetypes=analysis_data.get("character_archetypes", []),
            reusable_formula=analysis_data.get("reusable_formula", ""),
            created_at=datetime.now().isoformat()
        )
        
    except json.JSONDecodeError as e:
        raise HTTPException(status_code=500, detail=f"Failed to parse analysis: {str(e)}")
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Analysis failed: {str(e)}")

# ============ 人设一致性检测 ============

class ConsistencyCheckRequest(BaseModel):
    chapter_content: str  # 用户写的章节内容
    chapter_number: int
    character_names: List[str]  # 要检测的角色名列表

class ConsistencyIssue(BaseModel):
    character_name: str
    issue_type: Literal["性格偏差", "行为矛盾", "能力超限", "动机不明", "关系混乱"]
    severity: Literal["轻微", "中等", "严重"]
    description: str
    suggestion: str
    line_reference: Optional[str] = None

class ConsistencyCheckResponse(BaseModel):
    chapter_number: int
    overall_score: int  # 0-100分
    issues: List[ConsistencyIssue]
    summary: str
    checked_at: str

@app.post("/api/consistency/check", response_model=ConsistencyCheckResponse)
async def check_character_consistency(request: ConsistencyCheckRequest):
    """检测人设一致性"""
    
    # 获取角色信息
    user_id = "default"
    characters = character_db.get(user_id, [])
    target_characters = [c for c in characters if c.name in request.character_names]
    
    if not target_characters:
        raise HTTPException(status_code=400, detail="未找到指定角色，请先创建角色档案")
    
    # 构建角色信息字符串
    character_info = "\n\n".join([
        f"【{char.name}】\n"
        f"- 角色定位：{char.role_type}\n"
        f"- 性格特征：{char.personality or '未设定'}\n"
        f"- 核心动机：{char.motivation or '未设定'}\n"
        f"- 背景经历：{char.background or '未设定'}\n"
        f"- 成长弧线：{char.arc or '未设定'}"
        for char in target_characters
    ])
    
    prompt = f"""你是一位资深网文编辑，专门负责审核稿件的人设一致性。
请对比以下角色设定和章节内容，检测是否存在OOC（Out of Character）问题。

【角色设定】
{character_info}

【待检测章节】第{request.chapter_number}章
{request.chapter_content}

【检测要求】
1. 检查角色行为是否符合其性格设定
2. 检查角色能力是否超出其成长阶段应有的水平
3. 检查角色动机是否合理且一致
4. 检查角色间关系是否符合设定
5. 识别任何可能导致读者出戏的行为

【输出格式】
请输出JSON格式：
{{
    "overall_score": 85,  // 整体一致性评分（0-100）
    "issues": [
        {{
            "character_name": "角色名",
            "issue_type": "性格偏差/行为矛盾/能力超限/动机不明/关系混乱",
            "severity": "轻微/中等/严重",
            "description": "具体问题描述",
            "suggestion": "修改建议",
            "line_reference": "相关原文片段"
        }}
    ],
    "summary": "整体评价和建议"
}}

注意：
1. 如果没有问题，issues可以为空数组
2. severity分级标准：
   - 轻微：细节偏差，不影响整体阅读
   - 中等：明显违和，需要修改
   - 严重：严重崩人设，必须重写
3. 务必给出具体的修改建议，而非仅指出问题
"""
    
    try:
        result = await call_deepseek(prompt)
        
        # 提取JSON部分
        import re
        json_match = re.search(r'\{.*\}', result, re.DOTALL)
        if json_match:
            check_data = json.loads(json_match.group())
        else:
            check_data = json.loads(result)
        
        from datetime import datetime
        return ConsistencyCheckResponse(
            chapter_number=request.chapter_number,
            overall_score=check_data.get("overall_score", 80),
            issues=check_data.get("issues", []),
            summary=check_data.get("summary", "检测完成"),
            checked_at=datetime.now().isoformat()
        )
        
    except json.JSONDecodeError as e:
        raise HTTPException(status_code=500, detail=f"Failed to parse check result: {str(e)}")
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Consistency check failed: {str(e)}")

# ============ 角色管理API（简化版） ============

from typing import Dict

# 内存存储（MVP阶段）
character_db: Dict[str, List[Character]] = {}

@app.post("/api/characters")
def create_character(character: Character, user_id: str = "default"):
    """创建角色"""
    if user_id not in character_db:
        character_db[user_id] = []
    character_db[user_id].append(character)
    return {"status": "success", "character": character}

@app.get("/api/characters")
def list_characters(user_id: str = "default"):
    """获取角色列表"""
    characters = character_db.get(user_id, [])
    return {"characters": characters}

@app.get("/api/characters/{character_name}")
def get_character(character_name: str, user_id: str = "default"):
    """获取单个角色"""
    characters = character_db.get(user_id, [])
    for char in characters:
        if char.name == character_name:
            return {"character": char}
    raise HTTPException(status_code=404, detail="Character not found")

# ============ 导出功能 ============

class ExportRequest(BaseModel):
    export_type: Literal["outline", "characters", "bestseller_analysis"]
    data: dict
    format: Literal["markdown", "word"]
    filename: Optional[str] = None

def generate_markdown_outline(data: dict) -> str:
    """生成Markdown格式大纲"""
    lines = []
    lines.append(f"# {data.get('title', '未命名作品')} 大纲")
    lines.append("")
    lines.append(f"> 生成时间：{datetime.now().strftime('%Y-%m-%d %H:%M')}")
    lines.append("")
    
    # 世界观
    world = data.get('world_setting', {})
    if world:
        lines.append("## 世界观设定")
        if world.get('time_background'):
            lines.append(f"- **时代背景**：{world['time_background']}")
        if world.get('power_system'):
            lines.append(f"- **力量体系**：{world['power_system']}")
        if world.get('factions'):
            lines.append(f"- **势力分布**：{world['factions']}")
        lines.append("")
    
    # 人物
    characters = data.get('characters', [])
    if characters:
        lines.append("## 人物设定")
        for char in characters:
            lines.append(f"### {char.get('name', '未命名')}")
            lines.append(f"- **角色**：{char.get('role', '未知')}")
            lines.append(f"- **特征**：{char.get('traits', '')}")
            lines.append(f"- **动机**：{char.get('goal', '')}")
            lines.append("")
    
    # 结构
    structure = data.get('structure', {})
    if structure:
        lines.append("## 故事结构")
        for act_key, act in structure.items():
            lines.append(f"### {act.get('name', act_key)}")
            lines.append(f"**章节范围**：{act.get('chapters', '')}")
            lines.append("")
            if act.get('key_points'):
                lines.append("**关键节点**：")
                for point in act['key_points']:
                    lines.append(f"- {point}")
                lines.append("")
    
    # 节奏表
    rhythm = data.get('rhythm_table', [])
    if rhythm:
        lines.append("## 爽点节奏表")
        lines.append("")
        lines.append("| 章节 | 情绪 | 动作 | 类型 |")
        lines.append("|------|------|------|------|")
        for row in rhythm[:10]:
            lines.append(f"| {row.get('chapters', '')} | {row.get('emotion', '')} | {row.get('action', '')} | {row.get('type', '')} |")
        lines.append("")
    
    return "\n".join(lines)

def generate_word_outline(data: dict) -> BytesIO:
    """生成Word格式大纲"""
    if not DOCS_ENABLED:
        raise HTTPException(status_code=500, detail="Word导出功能需要安装python-docx库")
    
    doc = Document()
    
    # 标题
    title = doc.add_heading(data.get('title', '未命名作品'), 0)
    title.alignment = WD_ALIGN_PARAGRAPH.CENTER
    
    # 生成时间
    doc.add_paragraph(f"生成时间：{datetime.now().strftime('%Y-%m-%d %H:%M')}", style='Caption')
    doc.add_paragraph()
    
    # 世界观
    world = data.get('world_setting', {})
    if world:
        doc.add_heading('世界观设定', level=1)
        if world.get('time_background'):
            doc.add_paragraph(f"时代背景：{world['time_background']}")
        if world.get('power_system'):
            doc.add_paragraph(f"力量体系：{world['power_system']}")
        if world.get('factions'):
            doc.add_paragraph(f"势力分布：{world['factions']}")
        doc.add_paragraph()
    
    # 人物
    characters = data.get('characters', [])
    if characters:
        doc.add_heading('人物设定', level=1)
        for char in characters:
            doc.add_heading(char.get('name', '未命名'), level=2)
            doc.add_paragraph(f"角色：{char.get('role', '未知')}")
            doc.add_paragraph(f"特征：{char.get('traits', '')}")
            doc.add_paragraph(f"动机：{char.get('goal', '')}")
    
    # 结构
    structure = data.get('structure', {})
    if structure:
        doc.add_heading('故事结构', level=1)
        for act_key, act in structure.items():
            doc.add_heading(act.get('name', act_key), level=2)
            doc.add_paragraph(f"章节范围：{act.get('chapters', '')}")
            if act.get('key_points'):
                doc.add_paragraph('关键节点：')
                for point in act['key_points']:
                    doc.add_paragraph(point, style='List Bullet')
    
    # 节奏表
    rhythm = data.get('rhythm_table', [])
    if rhythm:
        doc.add_heading('爽点节奏表', level=1)
        table = doc.add_table(rows=1, cols=4)
        table.style = 'Light Grid Accent 1'
        
        # 表头
        hdr_cells = table.rows[0].cells
        hdr_cells[0].text = '章节'
        hdr_cells[1].text = '情绪'
        hdr_cells[2].text = '动作'
        hdr_cells[3].text = '类型'
        
        # 数据
        for row in rhythm[:10]:
            row_cells = table.add_row().cells
            row_cells[0].text = row.get('chapters', '')
            row_cells[1].text = row.get('emotion', '')
            row_cells[2].text = row.get('action', '')
            row_cells[3].text = row.get('type', '')
    
    # 保存到内存
    buffer = BytesIO()
    doc.save(buffer)
    buffer.seek(0)
    return buffer

def generate_markdown_characters(characters: List[dict]) -> str:
    """生成Markdown格式角色列表"""
    lines = []
    lines.append("# 角色设定集")
    lines.append("")
    lines.append(f"> 生成时间：{datetime.now().strftime('%Y-%m-%d %H:%M')}")
    lines.append(f"> 角色数量：{len(characters)}")
    lines.append("")
    
    for char in characters:
        lines.append(f"## {char.get('name', '未命名')}")
        lines.append("")
        lines.append(f"- **角色定位**：{char.get('role_type', '未知')}")
        if char.get('gender'):
            lines.append(f"- **性别**：{char.get('gender')}")
        if char.get('age'):
            lines.append(f"- **年龄**：{char.get('age')}岁")
        if char.get('appearance'):
            lines.append(f"- **外貌**：{char.get('appearance')}")
        if char.get('personality'):
            lines.append(f"- **性格**：{char.get('personality')}")
        if char.get('background'):
            lines.append(f"- **背景**：{char.get('background')}")
        if char.get('motivation'):
            lines.append(f"- **动机**：{char.get('motivation')}")
        if char.get('arc'):
            lines.append(f"- **成长弧线**：{char.get('arc')}")
        lines.append("")
    
    return "\n".join(lines)

@app.post("/api/export")
async def export_data(request: ExportRequest):
    """导出数据"""
    
    filename = request.filename or f"export_{datetime.now().strftime('%Y%m%d_%H%M%S')}"
    
    if request.export_type == "outline":
        if request.format == "markdown":
            content = generate_markdown_outline(request.data)
            return StreamingResponse(
                BytesIO(content.encode('utf-8')),
                media_type="text/markdown",
                headers={"Content-Disposition": f"attachment; filename={filename}.md"}
            )
        elif request.format == "word":
            buffer = generate_word_outline(request.data)
            return StreamingResponse(
                buffer,
                media_type="application/vnd.openxmlformats-officedocument.wordprocessingml.document",
                headers={"Content-Disposition": f"attachment; filename={filename}.docx"}
            )
    
    elif request.export_type == "characters":
        if request.format == "markdown":
            content = generate_markdown_characters(request.data.get('characters', []))
            return StreamingResponse(
                BytesIO(content.encode('utf-8')),
                media_type="text/markdown",
                headers={"Content-Disposition": f"attachment; filename={filename}.md"}
            )
    
    raise HTTPException(status_code=400, detail="不支持的导出类型或格式")

# ============ 用户认证API ============

@app.post("/api/auth/register", response_model=TokenResponse)
async def register(request: UserRegister):
    """用户注册"""
    # 检查用户名是否已存在
    for user in users_db.values():
        if user["username"] == request.username:
            raise HTTPException(status_code=400, detail="用户名已存在")
        if user["email"] == request.email:
            raise HTTPException(status_code=400, detail="邮箱已被注册")
    
    # 创建新用户
    import uuid
    user_id = str(uuid.uuid4())
    hashed_password = get_password_hash(request.password)
    
    user = {
        "id": user_id,
        "username": request.username,
        "email": request.email,
        "hashed_password": hashed_password,
        "created_at": datetime.now().isoformat(),
    }
    users_db[user_id] = user
    
    # 生成令牌
    access_token = create_access_token(data={"sub": user_id})
    
    return TokenResponse(
        access_token=access_token,
        token_type="bearer",
        user=UserResponse(
            id=user_id,
            username=request.username,
            email=request.email,
            created_at=user["created_at"],
        )
    )

@app.post("/api/auth/login", response_model=TokenResponse)
async def login(request: UserLogin):
    """用户登录"""
    # 查找用户
    user = None
    for u in users_db.values():
        if u["username"] == request.username:
            user = u
            break
    
    if not user:
        raise HTTPException(status_code=401, detail="用户名或密码错误")
    
    # 验证密码
    if not verify_password(request.password, user["hashed_password"]):
        raise HTTPException(status_code=401, detail="用户名或密码错误")
    
    # 生成令牌
    access_token = create_access_token(data={"sub": user["id"]})
    
    return TokenResponse(
        access_token=access_token,
        token_type="bearer",
        user=UserResponse(
            id=user["id"],
            username=user["username"],
            email=user["email"],
            created_at=user["created_at"],
        )
    )

@app.get("/api/auth/me", response_model=UserResponse)
async def get_me(current_user: dict = Depends(get_current_user)):
    """获取当前用户信息"""
    return UserResponse(
        id=current_user["id"],
        username=current_user["username"],
        email=current_user["email"],
        created_at=current_user["created_at"],
    )

# ============ 启动 ============

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
