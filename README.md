# CamFlow

**English** | [한국어](#ko)

Paint with your fingertip in a sea of cosmic particles.

CamFlow turns a laptop webcam into the controller for a particle universe. It was made to catch people's eye in a physical space: walk up, raise a hand, and the trail of your index finger bursts into swirling light. No mouse, no instructions, no app to install for the visitor.

## Demo

<!-- Add a demo GIF here, e.g. ![demo](docs/demo.gif) -->

The screen is split in two: particles on the left, your mirrored webcam on the right.

1. Raise a hand — a glowing marker appears on your index fingertip.
2. Move your finger — particles stream out and curl behind it.
3. Pinch — a glass orb drops in and pulls particles toward it.
4. Open your palm — a ripple pushes them away.
5. Walk away — after a few seconds the universe keeps flowing on its own.

## Features

- **Fingertip control** — MediaPipe hand tracking with smoothing to reduce jitter.
- **Up to 25,000 particles** moving on curl noise, with bloom, built on Three.js.
- **Gestures** — pinch for an attractor, open palm for a repulsor. Each lasts 10 seconds.
- **Ambient mode** — takes over when no hand is visible.
- **Shared universe** — everyone connected to the same server sees each other's cursors and force fields.
- **Mouse fallback** — if the camera is unavailable, you can play with the mouse.

## Install & Run

**Requirements:** [Node.js](https://nodejs.org) LTS, a recent Chrome or Edge, a webcam, and an internet connection (the hand tracking model is loaded from a CDN). No API key is needed.

```powershell
git clone https://github.com/KwonTaeJunDS/camflow.git
cd camflow/cosmic-flow
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) and allow camera access. Open a second tab to try the shared universe.

The video is processed in your browser and is not uploaded. Only pointer positions and force fields are sent to the server.

## Controls

| Action | Camera | Mouse fallback |
|---|---|---|
| Emit particles | Move your index finger | Move the mouse |
| Attractor | Pinch (thumb + index) | Left click |
| Repulsor | Open palm | Right click or `Space` |

The fingertip marker is cyan when tracking is confident and red when it is not — move your hand toward the camera.

## Credits & License

Built on the Cosmic Flow app from Google AI Studio, extended with webcam hand input. Licensed under [Apache 2.0](LICENSE).

---

<a id="ko"></a>

# CamFlow (한국어)

[English](#camflow) | **한국어**

손끝으로 우주 파티클을 그리는 웹캠 인터랙션입니다.

CamFlow는 노트북 웹캠을 파티클 우주의 컨트롤러로 만듭니다. 오프라인 공간에서 사람들의 눈길을 끌고 발길을 멈추게 하려고 만들었습니다. 다가와서 손을 들면 검지의 궤적이 소용돌이치는 빛으로 터져 나옵니다. 마우스도, 설명도, 관람객이 설치할 것도 필요 없습니다.

## 데모

<!-- 데모 GIF를 여기에 추가: 예) ![demo](docs/demo.gif) -->

화면은 둘로 나뉩니다. 왼쪽은 파티클, 오른쪽은 좌우 반전된 내 웹캠입니다.

1. 손을 들면 검지 끝에 빛나는 마커가 생깁니다.
2. 손가락을 움직이면 파티클이 뿜어져 나와 소용돌이칩니다.
3. 꼬집으면 유리 구슬이 생겨 파티클을 끌어당깁니다.
4. 손바닥을 펴면 파동이 파티클을 밀어냅니다.
5. 자리를 떠나면 몇 초 뒤 우주가 스스로 흐릅니다.

## 특징

- **손끝 조작** — MediaPipe 손 추적에 떨림 보정을 더했습니다.
- **최대 25,000개 파티클** — 컬 노이즈로 움직이며 블룸 효과가 적용됩니다(Three.js).
- **제스처** — 꼬집기는 인력장, 손바닥은 척력장을 만듭니다. 각각 10초 동안 유지됩니다.
- **대기 모드** — 손이 보이지 않으면 자동으로 전환됩니다.
- **함께 쓰는 우주** — 같은 서버에 접속한 사람들은 서로의 커서와 힘의 장을 봅니다.
- **마우스 대체 입력** — 카메라를 쓸 수 없으면 마우스로 조작합니다.

## 설치 및 실행

**준비물:** [Node.js](https://nodejs.org) LTS, 최신 Chrome 또는 Edge, 웹캠, 인터넷 연결(손 추적 모델을 CDN에서 불러옵니다). API 키는 필요 없습니다.

```powershell
git clone https://github.com/KwonTaeJunDS/camflow.git
cd camflow/cosmic-flow
npm install
npm run dev
```

[http://localhost:3000](http://localhost:3000)에 접속해 카메라를 허용하세요. 탭을 하나 더 열면 함께 쓰는 우주를 확인할 수 있습니다.

영상은 브라우저 안에서 처리되며 업로드하지 않습니다. 서버에는 포인터 위치와 힘의 장만 전송됩니다.

## 조작법

| 동작 | 카메라 | 마우스 대체 |
|---|---|---|
| 파티클 방출 | 검지 움직이기 | 마우스 움직이기 |
| 인력장 | 꼬집기 (엄지+검지) | 왼쪽 클릭 |
| 척력장 | 손바닥 펴기 | 오른쪽 클릭 또는 `Space` |

손끝 마커는 추적이 안정적이면 하늘색, 불안정하면 빨간색입니다. 빨간색이면 손을 카메라 쪽으로 옮기세요.

## 출처와 라이선스

Google AI Studio의 Cosmic Flow 앱을 바탕으로 웹캠 손 입력을 더했습니다. [Apache 2.0](LICENSE) 라이선스입니다.
