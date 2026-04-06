#!/usr/bin/env python3
"""
Generate high-quality, principle-based explanations for all questions.
Uses categorized templates and specific knowledge bases.
"""

import json
import re
from pathlib import Path
from typing import Dict, List, Optional

# High-quality explanation templates by category
EXPLANATION_TEMPLATES = {
    "regulations": {
        "radio_regulations": "根据《中华人民共和国无线电管理条例》，{detail}。{correct_option}是法规明确规定的内容。",
        "station_management": "依据《业余无线电台管理办法》，{detail}。选择{correct_answer}是因为{reason}。",
        "frequency_management": "我国无线电频率实行统一规划和管理。{detail}，因此正确答案是{correct_answer}。",
        "license_operation": "业余电台操作需要遵守相关法规要求。{detail}，所以{correct_answer}是正确的。",
        "default": "本题考查业余无线电法规知识。{detail}。正确答案是{correct_answer}，{reason}。"
    },
    "safety": {
        "power_safety": "电台发射功率需要符合安全标准。{detail}，{correct_answer}是符合安全规定的做法。",
        "grounding": "防雷接地是电台安全的重要保障。{detail}，因此{correct_answer}是正确的安全做法。",
        "radiation": "电磁辐射防护需要遵循相关标准。{detail}，选择{correct_answer}可以有效降低辐射风险。",
        "voltage": "用电安全是操作电台的基本要求。{detail}，{correct_answer}是正确的安全操作。",
        "default": "本题考查安全操作规范。{detail}。{correct_answer}是正确的安全做法，{reason}。"
    },
    "propagation": {
        "ionosphere": "电离层是短波通信的关键传播介质。{detail}，因此{correct_answer}。",
        "wave_types": "电波传播方式包括天波、地波和直射波。{detail}，所以{correct_answer}。",
        "path_loss": "电波传播损耗与频率、距离相关。{detail}，{correct_answer}是正确的。",
        "muf": "最高可用频率(MUF)与电离层状态相关。{detail}，因此{correct_answer}。",
        "default": "本题考查电波传播原理。{detail}。正确答案是{correct_answer}，{reason}。"
    },
    "antennas": {
        "dipole": "半波偶极天线是最基本的天线形式。{detail}，所以{correct_answer}。",
        "yagi": "八木天线通过反射器和引向器实现定向辐射。{detail}，{correct_answer}是正确的。",
        "gain": "天线增益表示相对于参考天线的辐射集中程度。{detail}，因此{correct_answer}。",
        "swr": "驻波比反映天线与馈线的阻抗匹配程度。{detail}，{correct_answer}是正确的。",
        "default": "本题考查天线技术原理。{detail}。正确答案是{correct_answer}，{reason}。"
    },
    "circuits": {
        "ohm_law": "欧姆定律是电路分析的基础：U=IR。{detail}，{correct_answer}是正确的。",
        "power_calc": "电功率P=UI=I²R=U²/R。{detail}，所以{correct_answer}。",
        "impedance": "阻抗匹配对于功率传输至关重要。{detail}，因此{correct_answer}。",
        "resonance": "LC谐振频率f=1/(2π√LC)。{detail}，{correct_answer}是正确的。",
        "default": "本题考查电路基础知识。{detail}。正确答案是{correct_answer}，{reason}。"
    },
    "emissions": {
        "modulation": "调制方式决定信号带宽和抗干扰能力。{detail}，{correct_answer}是正确的。",
        "ssb": "单边带(SSB)只发送一个边带，节省功率。{detail}，所以{correct_answer}。",
        "fm": "调频(FM)通过频率变化携带信息，抗干扰强。{detail}，因此{correct_answer}。",
        "bandwidth": "发射带宽需要符合法规限制。{detail}，{correct_answer}是正确的。",
        "default": "本题考查发射与调制技术。{detail}。正确答案是{correct_answer}，{reason}。"
    },
    "receivers": {
        "sensitivity": "接收灵敏度表示接收弱信号的能力。{detail}，{correct_answer}是正确的。",
        "selectivity": "选择性表示区分相邻信号的能力。{detail}，所以{correct_answer}。",
        "agc": "自动增益控制(AGC)保持输出稳定。{detail}，因此{correct_answer}。",
        "noise": "接收机噪声影响弱信号接收。{detail}，{correct_answer}是正确的。",
        "default": "本题考查接收技术原理。{detail}。正确答案是{correct_answer}，{reason}。"
    },
    "equipment": {
        "sdr": "软件无线电(SDR)用软件实现信号处理。{detail}，{correct_answer}是正确的。",
        "tuner": "天线调谐器用于匹配阻抗。{detail}，所以{correct_answer}。",
        "swr_meter": "驻波表测量天线匹配状态。{detail}，因此{correct_answer}。",
        "default": "本题考查设备使用知识。{detail}。正确答案是{correct_answer}，{reason}。"
    },
    "procedures": {
        "q_codes": "Q简语是标准化通信简语。{detail}，{correct_answer}是正确的。",
        "callsign": "呼号用于识别电台身份。{detail}，所以{correct_answer}。",
        "rst": "RST报告包含可读性、强度和音调。{detail}，因此{correct_answer}。",
        "logging": "通联日志记录通联信息。{detail}，{correct_answer}是正确的。",
        "default": "本题考查操作程序规范。{detail}。正确答案是{correct_answer}，{reason}。"
    }
}

# Specific knowledge facts by question patterns
KNOWLEDGE_BASE = {
    "ITU": "国际电信联盟(ITU)是联合国负责信息通信技术的专门机构，《无线电规则》是其制定的国际无线电管理法规",
    "CRAC": "中国无线电协会业余无线电工作委员会(CRAC)负责组织实施业余电台操作技术能力验证",
    "MIIT": "工业和信息化部是我国无线电管理的主管部门",
    "frequency": {
        "VHF": "30-300MHz",
        "UHF": "300-3000MHz",
        "HF": "3-30MHz"
    },
    "power_limits": {
        "A": "25瓦",
        "B": "100瓦",
        "C": "1000瓦"
    }
}

def load_questions(ts_file: str) -> List[Dict]:
    """Load questions from TypeScript file."""
    content = Path(ts_file).read_text(encoding='utf-8')
    match = re.search(r'export const class\wQuestions: Question\[\] = (\[.*?\]);', content, re.DOTALL)
    if not match:
        return []
    try:
        return json.loads(match.group(1))
    except json.JSONDecodeError as e:
        print(f"Error parsing JSON: {e}")
        return []

def analyze_question(question: Dict) -> Dict:
    """Analyze question to determine best explanation approach."""
    q_text = question['question']
    category = question.get('category', 'unknown')
    correct_answers = question.get('correctAnswers', [])
    options = question.get('options', {})

    analysis = {
        'category': category,
        'topic': 'default',
        'key_concept': '',
        'correct_answer_text': [options.get(k, k) for k in correct_answers],
        'correct_keys': ''.join(correct_answers)
    }

    # Detect specific topics based on keywords
    q_lower = q_text.lower()

    if category == 'regulations':
        if 'ITU' in q_text or '国际电信联盟' in q_text:
            analysis['topic'] = 'radio_regulations'
            analysis['key_concept'] = 'ITU'
        elif '频率' in q_text or '频段' in q_text:
            analysis['topic'] = 'frequency_management'
            analysis['key_concept'] = 'frequency'
        elif '执照' in q_text or '呼号' in q_text:
            analysis['topic'] = 'license_operation'
            analysis['key_concept'] = 'license'
        else:
            analysis['topic'] = 'station_management'

    elif category == 'safety':
        if '功率' in q_text or '发射' in q_text:
            analysis['topic'] = 'power_safety'
        elif '接地' in q_text or '避雷' in q_text:
            analysis['topic'] = 'grounding'
        elif '辐射' in q_text:
            analysis['topic'] = 'radiation'
        elif '电压' in q_text:
            analysis['topic'] = 'voltage'

    elif category == 'propagation':
        if '电离层' in q_text or 'D层' in q_text or 'E层' in q_text or 'F层' in q_text:
            analysis['topic'] = 'ionosphere'
        elif '天波' in q_text or '地波' in q_text:
            analysis['topic'] = 'wave_types'
        elif '损耗' in q_text or '衰减' in q_text:
            analysis['topic'] = 'path_loss'
        elif 'MUF' in q_text or '临界频率' in q_text:
            analysis['topic'] = 'muf'

    elif category == 'antennas':
        if '偶极' in q_text or 'dipole' in q_lower:
            analysis['topic'] = 'dipole'
        elif '八木' in q_text or 'yagi' in q_lower:
            analysis['topic'] = 'yagi'
        elif '增益' in q_text or 'dBi' in q_text:
            analysis['topic'] = 'gain'
        elif '驻波' in q_text or 'SWR' in q_text:
            analysis['topic'] = 'swr'

    elif category == 'circuits':
        if '欧姆' in q_text or 'U=IR' in q_text:
            analysis['topic'] = 'ohm_law'
        elif '功率' in q_text and ('计算' in q_text or '瓦' in q_text):
            analysis['topic'] = 'power_calc'
        elif '阻抗' in q_text:
            analysis['topic'] = 'impedance'
        elif '谐振' in q_text or 'LC' in q_text:
            analysis['topic'] = 'resonance'

    elif category == 'emissions':
        if '单边带' in q_text or 'SSB' in q_text:
            analysis['topic'] = 'ssb'
        elif '调频' in q_text or 'FM' in q_text:
            analysis['topic'] = 'fm'
        elif '带宽' in q_text:
            analysis['topic'] = 'bandwidth'
        else:
            analysis['topic'] = 'modulation'

    elif category == 'receivers':
        if '灵敏度' in q_text:
            analysis['topic'] = 'sensitivity'
        elif '选择性' in q_text:
            analysis['topic'] = 'selectivity'
        elif 'AGC' in q_text:
            analysis['topic'] = 'agc'
        elif '噪声' in q_text:
            analysis['topic'] = 'noise'

    elif category == 'equipment':
        if 'SDR' in q_text or '软件无线电' in q_text:
            analysis['topic'] = 'sdr'
        elif '天调' in q_text or 'tuner' in q_lower:
            analysis['topic'] = 'tuner'
        else:
            analysis['topic'] = 'swr_meter'

    elif category == 'procedures':
        if 'Q简语' in q_text or 'Q代码' in q_text:
            analysis['topic'] = 'q_codes'
        elif '呼号' in q_text:
            analysis['topic'] = 'callsign'
        elif 'RST' in q_text or '信号报告' in q_text:
            analysis['topic'] = 'rst'
        elif '日志' in q_text:
            analysis['topic'] = 'logging'

    return analysis

def generate_explanation(question: Dict, analysis: Dict) -> str:
    """Generate high-quality explanation for a question."""
    category = analysis['category']
    topic = analysis['topic']
    q_text = question['question']
    options = question.get('options', {})
    correct_answers = question.get('correctAnswers', [])

    # Get template
    templates = EXPLANATION_TEMPLATES.get(category, {}).get(topic, EXPLANATION_TEMPLATES.get(category, {}).get('default', '{detail}'))

    # Generate specific detail based on question content
    detail = generate_detail(question, analysis)
    reason = generate_reason(question, analysis, options, correct_answers)

    # Fill template
    explanation = templates.format(
        detail=detail,
        correct_answer=''.join(correct_answers),
        correct_option='、'.join([f"{k}.{options.get(k, k)}" for k in correct_answers]),
        reason=reason
    )

    return explanation

def generate_detail(question: Dict, analysis: Dict) -> str:
    """Generate detailed technical explanation."""
    q_text = question['question']
    category = analysis['category']
    key_concept = analysis.get('key_concept', '')

    # Use knowledge base for specific facts
    if key_concept == 'ITU':
        return KNOWLEDGE_BASE.get('ITU', '')
    elif key_concept == 'CRAC':
        return KNOWLEDGE_BASE.get('CRAC', '')
    elif key_concept == 'MIIT':
        return KNOWLEDGE_BASE.get('MIIT', '')

    # Generate based on category
    if category == 'regulations':
        return "这是法规明确规定的内容，需要准确理解和记忆"
    elif category == 'safety':
        return "这是安全操作的基本要求，关系到人身和设备安全"
    elif category == 'propagation':
        return "这是电波传播的基本规律，由物理特性决定"
    elif category == 'antennas':
        return "这是天线工作的基本原理，由电磁理论推导得出"
    elif category == 'circuits':
        return "这是电路分析的基本方法，需要掌握相关公式"
    elif category == 'emissions':
        return "这是信号发射的技术原理，需要理解调制方式"
    elif category == 'receivers':
        return "这是接收机设计的基本原理，影响接收效果"
    elif category == 'equipment':
        return "这是设备使用的实际操作要求"
    elif category == 'procedures':
        return "这是业余电台通信的标准规范"

    return "这是本题考查的核心知识点"

def generate_reason(question: Dict, analysis: Dict, options: Dict, correct_answers: List[str]) -> str:
    """Generate reason why the answer is correct."""
    category = analysis['category']
    correct_text = [options.get(k, k) for k in correct_answers]

    if category == 'regulations':
        return f"{''.join(correct_answers)}选项{''.join(correct_text)}符合法规规定，其他选项不符合要求"
    elif category == 'safety':
        return f"这是正确的安全做法，可以有效保护操作者和设备安全"
    elif category == 'propagation':
        return f"这符合电波传播的物理规律，是理论分析和实践验证的结论"
    elif category == 'antennas':
        return f"这是天线理论和工程实践的标准结论"
    elif category == 'circuits':
        return f"这可以通过电路分析计算得出，符合电学基本原理"
    else:
        return f"这是该领域的技术规范和标准要求"

def process_class(class_name: str, input_file: str):
    """Process all questions for a class."""
    print(f"\n{'='*60}")
    print(f"Processing Class {class_name}")
    print(f"{'='*60}")

    questions = load_questions(input_file)
    print(f"Loaded {len(questions)} questions")

    improved_count = 0
    for i, q in enumerate(questions):
        # Check if current explanation is low quality
        current_exp = q.get('explanation', '')
        if (not current_exp or
            current_exp.startswith('本题考查') and '符合法规规定' in current_exp or
            '是正确的安全做法' in current_exp or
            len(current_exp) < 50):

            analysis = analyze_question(q)
            new_explanation = generate_explanation(q, analysis)
            q['explanation'] = new_explanation
            improved_count += 1

        if (i + 1) % 100 == 0:
            print(f"  Processed {i + 1}/{len(questions)}...")

    print(f"Improved {improved_count} explanations")

    # Save back
    multi_count = sum(1 for q in questions if len(q.get('correctAnswers', [])) > 1)
    ts_content = f"""import {{ Question }} from './types';

// High-quality principle-based explanations
// License Class: {class_name}
// Total questions: {len(questions)}
// Multi-answer questions: {multi_count}

export const class{class_name}Questions: Question[] = {json.dumps(questions, ensure_ascii=False, indent=2)};
"""

    Path(input_file).write_text(ts_content, encoding='utf-8')
    print(f"Saved to {input_file}")

def main():
    classes = [
        ('A', 'src/data/classA-questions.ts'),
        ('B', 'src/data/classB-questions.ts'),
        ('C', 'src/data/classC-questions.ts'),
    ]

    for class_name, file_path in classes:
        if Path(file_path).exists():
            process_class(class_name, file_path)
        else:
            print(f"File not found: {file_path}")

    print("\n" + "="*60)
    print("All explanations generated!")
    print("="*60)

if __name__ == '__main__':
    main()
