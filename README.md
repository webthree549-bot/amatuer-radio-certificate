# 业余无线电学习考试平台

Amateur Radio License Learning and Exam Platform

基于 Next.js + TypeScript + Tailwind CSS 构建的业余无线电操作证学习与模拟考试网站。

## 题库统计

已导入官方题库，共 **3,108** 道真题，包含单选题和多选题：

| 类别 | 题目数量 | 单选题 | 多选题 |
|------|----------|--------|--------|
| A类 | 683 题 | 547 | 136 |
| B类 | 1,143 题 | 947 | 196 |
| C类 | 1,282 题 | 1,072 | 210 |
| **合计** | **3,108** | **2,566** | **542** |

> 注：A/B/C类之间有共用题目，实际独特题目约2,500道。每道题使用[I]MC编号作为唯一ID。

## 功能特性

### 📚 学习模式
- 按分类浏览题目（法律法规、安全操作、电波传播、天线技术等）
- **答案解析** - 每道题显示详细解析
- **选项顺序** - 支持固定/随机选项顺序切换（用于记忆训练）
- 多选题支持 - 自动识别单选/多选，选择多个答案后提交
- 答题反馈 - 正确显示绿色，错误显示红色

### 📝 模拟考试
两种考试模式：

**真实考试模式**
- 严格按照官方考试要求出题
- A类：30题/40分钟，及格25分(83%)
- B类：50题/60分钟，及格40分(80%)
- C类：80题/90分钟，及格60分(75%)
- 按真实考试题型分布出题

**自由练习模式**
- 自定义题量（5/10/15/20/30/50题）
- 可选择分类进行专项训练

### 🎯 答题界面
- 单选题和多选题界面完全一致，无区分
- 键盘快捷键：A/B/C/D 选择/取消，Enter 提交
- 答题卡显示当前进度和得分
- 考试结果回顾，显示正确答案和解析

## 快捷键

| 按键 | 功能 |
|------|------|
| A/B/C/D | 选择/取消选项 |
| Enter | 提交答案 |

## 快速开始

```bash
# 安装依赖
npm install

# 开发服务器
npm run dev

# 生产构建
npm run build

# 启动生产服务器
npm start
```

访问 http://localhost:3000

## 项目结构

```
src/
├── app/
│   ├── layout.tsx            # 根布局
│   ├── page.tsx              # 首页
│   └── globals.css           # 全局样式
├── components/
│   ├── LicenseSelector.tsx   # 操作证类别选择
│   ├── StudyMode.tsx         # 学习模式
│   └── QuizMode.tsx          # 考试模式
├── data/
│   ├── types.ts              # 类型定义
│   ├── exam-config.ts        # 考试配置
│   ├── questions.ts          # 题库汇总
│   ├── classA-questions.ts   # A类题库
│   ├── classB-questions.ts   # B类题库
│   └── classC-questions.ts   # C类题库
scripts/
├── extract-pdf-questions.py  # PDF提取工具
├── verify-questions.py       # 题库验证工具
└── import-questions.js       # 通用导入工具
```

## 考试配置

真实考试模式按以下标准配置：

| 类别 | 总题数 | 及格线 | 时间限制 | 题型分布 |
|------|--------|--------|----------|----------|
| A类 | 30题 | 25分 | 40分钟 | 法规10/安全7/传播9/天线3/电路1 |
| B类 | 50题 | 40分 | 60分钟 | 法规10/安全15/传播14/天线10/电路1 |
| C类 | 80题 | 60分 | 90分钟 | 法规11/安全20/传播20/天线26/电路3 |

## 导入新题库

如需从PDF更新题库：

```bash
# 安装依赖
pip3 install pdfplumber --user --break-system-packages

# 提取题库
python3 scripts/extract-pdf-questions.py test-base/A类题库.pdf --class A --ts-output src/data/classA-questions.ts
python3 scripts/extract-pdf-questions.py test-base/B类题库.pdf --class B --ts-output src/data/classB-questions.ts
python3 scripts/extract-pdf-questions.py test-base/C类题库.pdf --class C --ts-output src/data/classC-questions.ts
```

验证题库：
```bash
python3 scripts/verify-questions.py
```

## 测试

```bash
# 运行测试
npm test

# 运行测试并查看覆盖率
npm run test:coverage

# 监视模式运行测试
npm run test:watch
```

### 当前测试覆盖率

| 类别 | 覆盖率 |
|------|--------|
| Statements | ~75% |
| Branches | ~68% |
| Functions | ~67% |
| Lines | ~78% |

测试文件位于 `src/__tests__/` 目录。

## 技术栈

- [Next.js 16](https://nextjs.org/) - React 框架
- [TypeScript](https://www.typescriptlang.org/) - 类型安全
- [Tailwind CSS](https://tailwindcss.com/) - 样式
- [Jest](https://jestjs.io/) + [React Testing Library](https://testing-library.com/) - 测试
