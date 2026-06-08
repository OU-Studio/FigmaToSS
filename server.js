require('dotenv').config();
const express = require('express');
const cors = require('cors');
const multer = require('multer');
const fs = require('fs');
const path = require('path');
const axios = require('axios');

const app = express();
const upload = multer({ storage: multer.memoryStorage() });

app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.static('public'));

const ANTHROPIC_API_KEY = process.env.ANTHROPIC_API_KEY;

if (!ANTHROPIC_API_KEY) {
  console.error('ERROR: ANTHROPIC_API_KEY not set in environment variables');
  process.exit(1);
}

const SYSTEM_SPEC = `You are an expert at analyzing Figma designs and breaking them down into Squarespace build specs.

You understand the O&U Studio Squarespace workflow:
- Section IDs follow the pattern #[page-prefix]-[number] (e.g., #h-1, #h-2 for home page)
- Sections use 12-column grids with .span-x columns
- Blocks are stacked in .row elements unless they're full width
- Common patterns: hero (text + image side-by-side), features (grid or stacked), cards (with multi-block backgrounds), text blocks (full width or constrained)
- Typography is global (don't specify fonts in section CSS)
- Spacing is visual reference, not pixel-perfect

Your output should be a Markdown build spec that clearly describes:
1. What each section contains (layout, blocks, structure)
2. Column breakdown (e.g., ".span-8 containing two .span-4s")
3. Key visual treatments (backgrounds, spacing, alignment)
4. Any special patterns (multi-block backgrounds, aspect ratios, decorative elements)

Be concise. Focus on the structure, not design details. Infer reasonable defaults for spacing.`;

const SYSTEM_CSS = `You are an expert at writing Squarespace CSS following O&U Studio conventions.

Key rules you follow:
1. Always scope CSS from the section ID: #h-1 { ... }
2. Use direct child selectors to target columns: .span-12 > .row > .span-4
3. .row must have display: flex; explicitly before using alignment
4. Use !important freely for Squarespace overrides
5. Don't override font-family, font-size, font-weight on headings (handled globally)
6. Section backgrounds go on .section-background, not the section ID
7. Multi-block backgrounds: bg on .span-x, negative margin-top on first block
8. Gallery aspect ratio: .image-slide-anchor { padding-bottom: X% !important; }
9. Use responsive breakpoints: 1024px for tablet, 600px for mobile
10. Nest CSS naturally (Squarespace supports nesting like SCSS)

Generate only the CSS scaffold - the structural boilerplate that Joe will then refine with colors, spacing, and custom tweaks. Include comments for what needs to be customized.`;

app.post('/api/generate-spec', upload.single('image'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No image uploaded' });
    }

    const { designContext, pagePrefix } = req.body;

    if (!designContext || !pagePrefix) {
      return res.status(400).json({ error: 'Missing designContext or pagePrefix' });
    }

    const base64Image = req.file.buffer.toString('base64');
    const mimeType = req.file.mimetype || 'image/jpeg';

    const response = await axios.post(
      'https://api.anthropic.com/v1/messages',
      {
        model: 'claude-sonnet-4-20250514',
        max_tokens: 2000,
        system: SYSTEM_SPEC,
        messages: [
          {
            role: 'user',
            content: [
              {
                type: 'image',
                source: {
                  type: 'base64',
                  media_type: mimeType,
                  data: base64Image,
                },
              },
              {
                type: 'text',
                text: `Analyze this Figma design and generate a build spec for Squarespace. Use page prefix "${pagePrefix}" for section IDs.

Design context:
${designContext}

Format your response as a Markdown build spec with clear sections describing the layout, blocks, and key patterns for each section on this page.`,
              },
            ],
          },
        ],
      },
      {
        headers: {
          'x-api-key': ANTHROPIC_API_KEY,
          'anthropic-version': '2023-06-01',
        },
      }
    );

    const spec = response.data.content?.[0]?.text || 'Failed to generate spec';
    res.json({ spec });
  } catch (error) {
    console.error('Error generating spec:', error.message);
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/generate-css', async (req, res) => {
  try {
    const { buildSpec, pagePrefix } = req.body;

    if (!buildSpec || !pagePrefix) {
      return res.status(400).json({ error: 'Missing buildSpec or pagePrefix' });
    }

    const response = await axios.post(
      'https://api.anthropic.com/v1/messages',
      {
        model: 'claude-sonnet-4-20250514',
        max_tokens: 3000,
        system: SYSTEM_CSS,
        messages: [
          {
            role: 'user',
            content: `Based on this build spec, generate a CSS scaffold following O&U conventions.

Page prefix: ${pagePrefix}

Build Spec:
${buildSpec}

Output clean, well-structured CSS with:
- Each section scoped to its ID (#${pagePrefix}-1, #${pagePrefix}-2, etc.)
- Proper column selectors
- Responsive breakpoints
- Comments indicating where colors, spacing, and custom styles go
- No actual colors or pixel values yet - just the structure

Include a brief comment at the top listing what colors/spacing will need to be customized.`,
          },
        ],
      },
      {
        headers: {
          'x-api-key': ANTHROPIC_API_KEY,
          'anthropic-version': '2023-06-01',
        },
      }
    );

    const css = response.data.content?.[0]?.text || 'Failed to generate CSS';
    res.json({ css });
  } catch (error) {
    console.error('Error generating CSS:', error.message);
    res.status(500).json({ error: error.message });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
