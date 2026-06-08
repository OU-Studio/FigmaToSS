# Figma → Squarespace Generator

Generate Squarespace build specs and CSS scaffolds from Figma designs.

## Setup

### Local development

```bash
npm install
```

Create a `.env` file (copy from `.env.example`):

```
ANTHROPIC_API_KEY=your_key_here
PORT=3000
```

Run the server:

```bash
npm start
```

Visit `http://localhost:3000`

### Deploy to Railway

1. Connect your GitHub repo to Railway
2. Add the `ANTHROPIC_API_KEY` environment variable in Railway dashboard
3. Railway will auto-detect Node.js and use `npm start`

## Usage

1. Upload a Figma screenshot
2. Add design context (fonts, colors, spacing notes)
3. Click "Generate build spec" → get a Markdown breakdown of sections/layout
4. Click "Generate CSS scaffold" → get boilerplate CSS following O&U conventions
5. Copy both outputs and use in Squarespace

## How it works

- **Build Spec**: Claude reads your Figma screenshot and generates a structured breakdown of sections, columns, and layout patterns
- **CSS Scaffold**: Claude generates CSS boilerplate following your Squarespace conventions (section IDs, column selectors, responsive breakpoints, no font overrides)

You then copy the spec into Squarespace as a reference, and customize the CSS with colors, spacing, and final tweaks.

## Conventions

The generator uses O&U Studio Squarespace conventions:

- Section IDs: `#[page-prefix]-[number]` (e.g., `#h-1`, `#h-2`)
- 12-column grid layout with `.span-x` classes
- Flex layout for column alignment
- Responsive breakpoints: 1024px and 600px
- No font overrides on headings (handled globally)
- Section backgrounds on `.section-background`
- `!important` freely used for Squarespace overrides

See your Squarespace Knowledge Base for full conventions.
