# VMRA masking workflow

This workspace contains a reusable selective-blank script for the VMRA anatomy PDF.
It leaves sentence context visible and masks key anatomy terms in body text.
Inside anatomical figures, it masks figure labels/text more broadly.
Comic panels are detected and left unchanged.

## Run

```powershell
npm install
npm run mask:back
```

Default source PDF:

```text
C:/Users/Jeong/Desktop/25. 01. VMRA (2025).pdf
```

Outputs are written to `output/back/` and are intentionally ignored by Git.
For the Back chapter, the main outputs are:

- `VMRA_2025_1_Back_selective_blanks_chapter.pdf`
- `VMRA_2025_1_Back_selective_blanks_figures.pdf`

The script does not commit source PDFs or generated PDFs. Keep those in a private
cloud folder and regenerate them from the script on each computer.

## Multi-computer workflow

Use GitHub as the source of truth for scripts and settings only:

- `scripts/mask-vmra.js`
- `package.json`
- `package-lock.json`
- `.gitignore`
- this README

### Starting on another computer

```powershell
git clone https://github.com/pzxzs/anatomy.git
cd anatomy
npm install
```

Put the source PDF in the default location:

```text
C:/Users/Jeong/Desktop/25. 01. VMRA (2025).pdf
```

If the PDF is somewhere else, pass the path explicitly:

```powershell
node scripts/mask-vmra.js --chapter back --scale 3 --previews --input "D:/path/to/25. 01. VMRA (2025).pdf"
```

Then generate the Back chapter:

```powershell
npm run mask:back
```

### Before continuing work

Always pull the latest script changes first:

```powershell
git pull
```

Regenerate outputs locally after pulling. Do not rely on `output/` being present
in Git because generated PDFs are intentionally ignored.

### After changing scripts or settings

Commit and push only workflow files:

```powershell
git status
git add README.md package.json package-lock.json scripts/mask-vmra.js
git commit -m "Describe the workflow change"
git push
```

Do not add source PDFs, generated PDFs, `output/`, `work/`, `node_modules/`, or
`.tesseract-cache/`.

Do not keep chapter progress only in a local file. Track progress in a remote source of truth, such as a private GitHub Issue or Project checklist:

- `[x] 1. Back`
- `[ ] 2. Upper limb`
- `[ ] 3. Head and neck`

Keep copyrighted source PDFs and generated PDFs in a private cloud folder such as OneDrive, Google Drive, Dropbox, or GitHub Releases in a private repo. Git LFS can work, but it is less convenient for large generated PDFs and has quota limits.
