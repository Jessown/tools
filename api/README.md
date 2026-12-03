# 쓱툴 API (Cloudflare Workers)
- 주소: https://api.sseuktool.com
- 이 폴더가 바뀌면 Cloudflare Workers Builds가 자동으로 다시 배포합니다 (루트 디렉터리: `api`).
- 퀴즈방: Durable Object `QuizRoom` (방 하나 = 객체 하나, WebSocket 실시간). 방은 12시간 뒤 자동 삭제.
