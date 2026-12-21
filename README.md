# Video AI Labs — Three.js + 2D Raster HTML Video Studio

Kho lưu trữ skill **`threejs-html-video`** và các dự án video hoạt họa 3D/2D render trực tiếp từ HTML (Three.js + 2D Canvas Kinetic Typography + Web Audio SFX + thuyết minh tiếng Việt + xuất `.webm` bằng Playwright & FFmpeg).

Skill này được thiết kế **đa chủ đề và tái sử dụng** cho nhiều thể loại video khác nhau: **lịch sử, văn học, du lịch, thế giới, tin tức, khoa học, giáo dục, thiên nhiên/động vật**.

---

## Cài đặt Skill (`threejs-html-video`)

Skill nằm tại [`.agents/skills/threejs-html-video/SKILL.md`](.agents/skills/threejs-html-video/SKILL.md). Bạn có thể cài đặt để tái sử dụng ở bất kỳ dự án nào bằng một trong các cách sau:

### 1. Cài bằng `npx skills` (khuyên dùng)

```bash
# Cài vào dự án hiện tại
npx skills add lamminhthien-org/Video-ai-labs --skill threejs-html-video

# Hoặc cài global để dùng cho mọi dự án
npx skills add lamminhthien-org/Video-ai-labs --skill threejs-html-video -g
```

### 2. Cài bằng `npx ask-skill`

```bash
npx ask-skill add lamminhthien-org/Video-ai-labs --skill threejs-html-video
```

### 3. Cài thủ công (không cần CLI)

Sao chép thư mục `.agents/skills/threejs-html-video` vào thư mục skills của agent trên máy bạn:

```bash
# Global (dùng cho mọi project)
cp -R .agents/skills/threejs-html-video ~/.agents/skills/threejs-html-video

# Hoặc chỉ trong 1 project cụ thể
mkdir -p /path/to/your-project/.agents/skills
cp -R .agents/skills/threejs-html-video /path/to/your-project/.agents/skills/
```

---

## Dự án mẫu: `arctic-life-video` (Cuộc Sống Bắc Cực)

### Xem trực tiếp trên trình duyệt

```bash
cd arctic-life-video
python3 -m http.server 8080
# Mở http://localhost:8080
```

### Xuất video `.webm` (kèm âm thanh minh họa + thuyết minh tiếng Việt)

Yêu cầu: Node.js, `ffmpeg`, và Playwright Chromium.

```bash
cd arctic-life-video
npm install
npx playwright install chromium

# Xuất video 60s (1280x720, VP9 + Opus audio + giọng thuyết minh Linh trên macOS)
node scripts/export-webm.mjs --duration 60 --out output/cuoc-song-bac-cuc.webm

# Nếu muốn xuất không kèm thuyết minh (chỉ giữ nhạc nền + SFX):
node scripts/export-webm.mjs --duration 60 --out output/cuoc-song-bac-cuc.webm --no-voiceover
```

---

## Dự án mẫu 2: `capybara-wildlife-video` (Capybara in the Wild — Pantanal Wetlands)

Video hoạt họa 60 giây khám phá thế giới hoang dã của loài Capybara tại vùng đất ngập nước Pantanal (Nam Mỹ) qua 5 phân cảnh 3D (`.glb` PBR models: Capybara, Black Caiman, River Otter, Stork, Tropical Parrot, Palm Tree, Turtle) + đồ họa 2D Kinetic Typography + âm thanh vùng đầm lầy + thuyết minh tiếng Anh.

### Xem trực tiếp trên trình duyệt

```bash
cd capybara-wildlife-video
python3 -m http.server 8080
# Mở http://localhost:8080
```

### Xuất video `.webm` (VP9 + Opus audio + thuyết minh tiếng Anh)

```bash
cd capybara-wildlife-video
npm install
npx playwright install chromium

# Xuất video 60s (1280x720, VP9 + Opus audio + giọng thuyết minh Samantha trên macOS)
node scripts/export-webm.mjs --duration 60 --out output/capybara-in-the-wild.webm
```
