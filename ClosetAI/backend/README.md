# ClosetAI Backend

后端 API 服务，基于 Express + TypeScript。

## 开发

```bash
pnpm install
pnpm dev    # 启动开发服务器 http://localhost:4000
```

## API 规划

| 路径 | 方法 | 说明 |
|------|------|------|
| /api/health | GET | 健康检查 |
| /api/wardrobe | GET | 获取衣橱列表 |
| /api/wardrobe | POST | 添加衣物 |
| /api/outfit/recommend | POST | 搭配推荐 |

详见 [技术选型与架构](../docs/02-技术选型与架构.md)。
