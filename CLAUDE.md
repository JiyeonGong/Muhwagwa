# 무화과 — 작업 기준

- 기준 문서는 `RESTART.md` 하나다. 작업 전 반드시 읽는다.
- `archive/`는 과거 리서치·기획 자료(참고용)다. 그 안의 단계·게이트·배치 지시를 따르지 않는다.
- 제품 핵심 루프: 장기 목표(방향) → 7일 도전 → 매일 1탭 체크 → 7일 돌아보기 → 다음 도전. 이 루프에 도움이 안 되는 기능은 만들지 않는다.
- 사용자 0명 단계: 이력·버전 관리·이벤트 계측·동의 흐름 같은 인프라를 추가하지 않는다. 단순한 코드를 우선한다.
- 화면 문구는 친근한 한국어. 내부 용어/영어 enum을 화면에 노출하지 않는다.
- 앱 실행: `cd mobile && npx --yes --package node@22.13.1 --call "npm run ios"` (시스템 Node 22.7은 Expo SDK 58 미지원).
- 패키지 추가(`expo install`)는 래퍼 안에서 npx가 겹쳐 실패한다. 대신 Node 22.13.1의 bin 폴더를 PATH 앞에 두고 `./node_modules/.bin/expo install <패키지>`를 실행한다 (경로: `npx --yes --package node@22.13.1 --call 'dirname $(which node)'`).
- 변경 후 확인: `npm run typecheck`, `npm run lint`, `npm test` (같은 Node 래퍼 사용).
