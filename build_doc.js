const {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell,
  HeadingLevel, AlignmentType, BorderStyle, WidthType, ShadingType,
  LevelFormat, PageNumber, PageBreak, ExternalHyperlink, Footer, Header,
  VerticalAlign
} = require('docx');
const fs = require('fs');

// ─── COLORS ───────────────────────────────────────────────────────
const C = {
  brand:   '6D28D9', // Space K purple
  brandLt: 'EDE9FE',
  navy:    '1E1B4B',
  teal:    '0891B2',
  tealLt:  'ECFEFF',
  green:   '059669',
  greenLt: 'ECFDF5',
  red:     'DC2626',
  redLt:   'FEF2F2',
  amber:   'D97706',
  amberLt: 'FFFBEB',
  gray:    '374151',
  grayLt:  'F9FAFB',
  border:  'E5E7EB',
  white:   'FFFFFF',
  black:   '111827',
  code:    '1E1B4B',
  codeBg:  'F5F3FF',
};

// ─── HELPERS ──────────────────────────────────────────────────────
const pt = n => n * 2; // half-points
const B = { style: BorderStyle.SINGLE, size: 1, color: C.border };
const borders = { top: B, bottom: B, left: B, right: B };
const noBorder = { top: { style: BorderStyle.NONE }, bottom: { style: BorderStyle.NONE }, left: { style: BorderStyle.NONE }, right: { style: BorderStyle.NONE } };

function cell(text, opts = {}) {
  const { bg = C.white, bold = false, color = C.black, width = 2340, align = AlignmentType.LEFT, shade = false, colspan = 1, italic = false } = opts;
  return new TableCell({
    columnSpan: colspan,
    width: { size: width, type: WidthType.DXA },
    borders,
    shading: { fill: bg, type: ShadingType.CLEAR },
    margins: { top: 80, bottom: 80, left: 120, right: 120 },
    verticalAlign: VerticalAlign.CENTER,
    children: [new Paragraph({
      alignment: align,
      children: [new TextRun({ text, bold, color, size: pt(9), font: 'Calibri', italics: italic })]
    })]
  });
}

function hRow(cells) {
  return new TableRow({ children: cells, tableHeader: true });
}
function dRow(cells) {
  return new TableRow({ children: cells });
}

function h1(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_1,
    spacing: { before: 360, after: 160 },
    border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: C.brand, space: 8 } },
    children: [new TextRun({ text, bold: true, color: C.brand, size: pt(18), font: 'Calibri' })]
  });
}
function h2(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_2,
    spacing: { before: 280, after: 120 },
    children: [new TextRun({ text, bold: true, color: C.navy, size: pt(13), font: 'Calibri' })]
  });
}
function h3(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_3,
    spacing: { before: 200, after: 80 },
    children: [new TextRun({ text, bold: true, color: C.gray, size: pt(11), font: 'Calibri' })]
  });
}
function body(text, opts = {}) {
  const { bold = false, color = C.gray, before = 60, after = 60, italic = false } = opts;
  return new Paragraph({
    spacing: { before, after },
    children: [new TextRun({ text, bold, color, size: pt(10), font: 'Calibri', italics: italic })]
  });
}
function bullet(text, level = 0) {
  return new Paragraph({
    numbering: { reference: 'bullets', level },
    spacing: { before: 40, after: 40 },
    children: [new TextRun({ text, size: pt(10), font: 'Calibri', color: C.gray })]
  });
}
function numbered(text, level = 0) {
  return new Paragraph({
    numbering: { reference: 'numbers', level },
    spacing: { before: 40, after: 40 },
    children: [new TextRun({ text, size: pt(10), font: 'Calibri', color: C.gray })]
  });
}
function code(lines) {
  return lines.map((line, i) => new Paragraph({
    spacing: { before: i === 0 ? 80 : 0, after: i === lines.length - 1 ? 80 : 0 },
    shading: { fill: C.codeBg, type: ShadingType.CLEAR },
    indent: { left: 360 },
    border: i === 0
      ? { top: { style: BorderStyle.SINGLE, size: 1, color: C.border }, left: { style: BorderStyle.SINGLE, size: 6, color: C.brand } }
      : i === lines.length - 1
      ? { bottom: { style: BorderStyle.SINGLE, size: 1, color: C.border }, left: { style: BorderStyle.SINGLE, size: 6, color: C.brand } }
      : { left: { style: BorderStyle.SINGLE, size: 6, color: C.brand } },
    children: [new TextRun({ text: line, size: pt(8.5), font: 'Courier New', color: C.code })]
  }));
}
function callout(text, bg = C.brandLt, accent = C.brand, emoji = '💡') {
  return new Paragraph({
    spacing: { before: 120, after: 120 },
    shading: { fill: bg, type: ShadingType.CLEAR },
    indent: { left: 200 },
    border: { left: { style: BorderStyle.SINGLE, size: 8, color: accent, space: 8 } },
    children: [new TextRun({ text: `${emoji}  ${text}`, size: pt(9.5), font: 'Calibri', color: C.gray })]
  });
}
function gap(before = 120) {
  return new Paragraph({ spacing: { before, after: 0 }, children: [new TextRun('')] });
}
function pageBreak() {
  return new Paragraph({ children: [new PageBreak()] });
}
function inlineCode(text) {
  return new TextRun({ text, font: 'Courier New', size: pt(9), color: C.code, shading: { fill: C.codeBg } });
}

// ─── BADGE CELL ────────────────────────────────────────────────────
function badge(text, bg, color, width = 1200) {
  return new TableCell({
    width: { size: width, type: WidthType.DXA },
    borders: noBorder,
    shading: { fill: bg, type: ShadingType.CLEAR },
    margins: { top: 40, bottom: 40, left: 80, right: 80 },
    children: [new Paragraph({ alignment: AlignmentType.CENTER, children: [new TextRun({ text, bold: true, color, size: pt(8.5), font: 'Calibri' })] })]
  });
}

// ─── SECTION BANNER ───────────────────────────────────────────────
function sectionBanner(num, title, subtitle) {
  return new Table({
    width: { size: 9360, type: WidthType.DXA },
    columnWidths: [9360],
    rows: [new TableRow({
      children: [new TableCell({
        columnSpan: 1,
        width: { size: 9360, type: WidthType.DXA },
        borders: noBorder,
        shading: { fill: C.brand, type: ShadingType.CLEAR },
        margins: { top: 160, bottom: 160, left: 240, right: 240 },
        children: [
          new Paragraph({ children: [new TextRun({ text: `SECTION ${num}`, size: pt(8), bold: true, color: 'C4B5FD', font: 'Calibri', characterSpacing: 60 })] }),
          new Paragraph({ spacing: { before: 40 }, children: [new TextRun({ text: title, size: pt(16), bold: true, color: C.white, font: 'Calibri' })] }),
          new Paragraph({ spacing: { before: 40 }, children: [new TextRun({ text: subtitle, size: pt(9), color: 'C4B5FD', font: 'Calibri', italics: true })] }),
        ]
      })]
    })]
  });
}

// ══════════════════════════════════════════════════════════════════
//  DOCUMENT
// ══════════════════════════════════════════════════════════════════
const doc = new Document({
  numbering: {
    config: [
      { reference: 'bullets', levels: [
        { level: 0, format: LevelFormat.BULLET, text: '•', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 480, hanging: 240 } }, run: { font: 'Calibri' } } },
        { level: 1, format: LevelFormat.BULLET, text: '◦', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 800, hanging: 240 } }, run: { font: 'Calibri' } } },
      ]},
      { reference: 'numbers', levels: [
        { level: 0, format: LevelFormat.DECIMAL, text: '%1.', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 480, hanging: 240 } }, run: { font: 'Calibri' } } },
        { level: 1, format: LevelFormat.DECIMAL, text: '%2.', alignment: AlignmentType.LEFT, style: { paragraph: { indent: { left: 800, hanging: 240 } }, run: { font: 'Calibri' } } },
      ]},
    ]
  },
  styles: {
    default: { document: { run: { font: 'Calibri', size: pt(10), color: C.gray } } },
    paragraphStyles: [
      { id: 'Heading1', name: 'Heading 1', basedOn: 'Normal', next: 'Normal', quickFormat: true,
        run: { size: pt(18), bold: true, font: 'Calibri', color: C.brand },
        paragraph: { spacing: { before: 360, after: 160 }, outlineLevel: 0 } },
      { id: 'Heading2', name: 'Heading 2', basedOn: 'Normal', next: 'Normal', quickFormat: true,
        run: { size: pt(13), bold: true, font: 'Calibri', color: C.navy },
        paragraph: { spacing: { before: 280, after: 120 }, outlineLevel: 1 } },
      { id: 'Heading3', name: 'Heading 3', basedOn: 'Normal', next: 'Normal', quickFormat: true,
        run: { size: pt(11), bold: true, font: 'Calibri', color: C.gray },
        paragraph: { spacing: { before: 200, after: 80 }, outlineLevel: 2 } },
    ]
  },
  sections: [{
    properties: {
      page: {
        size: { width: 12240, height: 15840 },
        margin: { top: 1080, right: 1080, bottom: 1080, left: 1080 }
      }
    },
    headers: {
      default: new Header({
        children: [new Paragraph({
          border: { bottom: { style: BorderStyle.SINGLE, size: 4, color: C.brand, space: 6 } },
          children: [
            new TextRun({ text: '  Space K CRM', bold: true, size: pt(9), color: C.brand, font: 'Calibri' }),
            new TextRun({ text: '  ·  Full-Stack Architecture & Implementation Guide', size: pt(9), color: C.gray, font: 'Calibri' }),
          ]
        })]
      })
    },
    footers: {
      default: new Footer({
        children: [new Paragraph({
          alignment: AlignmentType.CENTER,
          border: { top: { style: BorderStyle.SINGLE, size: 4, color: C.border, space: 6 } },
          children: [
            new TextRun({ text: 'Space K Events Management  ·  Confidential  ·  Page ', size: pt(8.5), color: C.gray, font: 'Calibri' }),
            new TextRun({ children: [PageNumber.CURRENT], size: pt(8.5), color: C.gray, font: 'Calibri' }),
          ]
        })]
      })
    },
    children: [

      // ── COVER ────────────────────────────────────────────────────
      new Table({
        width: { size: 9360, type: WidthType.DXA },
        columnWidths: [9360],
        rows: [new TableRow({ children: [new TableCell({
          width: { size: 9360, type: WidthType.DXA },
          borders: noBorder,
          shading: { fill: C.brand, type: ShadingType.CLEAR },
          margins: { top: 600, bottom: 600, left: 400, right: 400 },
          children: [
            new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 0, after: 80 }, children: [new TextRun({ text: 'SPACE K', size: pt(9), bold: true, color: 'C4B5FD', font: 'Calibri', characterSpacing: 120 })] }),
            new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 0, after: 80 }, children: [new TextRun({ text: 'CRM Full-Stack Architecture', size: pt(26), bold: true, color: C.white, font: 'Calibri' })] }),
            new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 0, after: 80 }, children: [new TextRun({ text: 'Backend, Database & API Implementation Guide', size: pt(13), color: 'C4B5FD', font: 'Calibri', italics: true })] }),
            new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 200, after: 0 }, children: [new TextRun({ text: 'Events Management Platform  ·  Saudi Arabia Market', size: pt(9.5), color: 'DDD6FE', font: 'Calibri' })] }),
          ]
        })]})],
      }),
      gap(200),

      // Summary box
      new Table({
        width: { size: 9360, type: WidthType.DXA },
        columnWidths: [2240, 2240, 2440, 2440],
        rows: [
          hRow([
            cell('Component', { bg: C.navy, color: C.white, bold: true, width: 2240 }),
            cell('Technology', { bg: C.navy, color: C.white, bold: true, width: 2240 }),
            cell('Purpose', { bg: C.navy, color: C.white, bold: true, width: 2440 }),
            cell('Why Chosen', { bg: C.navy, color: C.white, bold: true, width: 2440 }),
          ]),
          dRow([cell('Runtime',  {width:2240}), cell('Node.js 20 LTS', {width:2240,bold:true,color:C.brand}), cell('JavaScript server runtime', {width:2440}), cell('Matches existing frontend JS', {width:2440})]),
          dRow([cell('Framework', {width:2240}), cell('Express.js', {width:2240,bold:true,color:C.brand}), cell('REST API & routing', {width:2440}), cell('Lightweight, fast, huge ecosystem', {width:2440})]),
          dRow([cell('Database', {width:2240}), cell('PostgreSQL 16', {width:2240,bold:true,color:C.brand}), cell('Relational data store', {width:2440}), cell('RBAC, joins, transactions', {width:2440})]),
          dRow([cell('ORM', {width:2240}), cell('Prisma ORM', {width:2240,bold:true,color:C.brand}), cell('Type-safe DB queries', {width:2440}), cell('Auto-migration, great DX', {width:2440})]),
          dRow([cell('Auth', {width:2240}), cell('JWT + bcrypt', {width:2240,bold:true,color:C.brand}), cell('Stateless authentication', {width:2440}), cell('Secure, scales easily', {width:2440})]),
          dRow([cell('Hosting', {width:2240}), cell('Railway / Render', {width:2240,bold:true,color:C.brand}), cell('Cloud deployment', {width:2440}), cell('Free tier, Middle East CDN', {width:2440})]),
        ]
      }),
      gap(160),
      pageBreak(),

      // ── SECTION 1: TECH STACK ─────────────────────────────────────
      sectionBanner('01', 'Tech Stack Recommendation', 'Modern, cost-effective stack that integrates with your existing HTML/JS frontend'),
      gap(160),

      h2('Why This Stack for Space K'),
      body('The following stack was chosen specifically for your use case: a Saudi-market B2C events business with an existing HTML/JS frontend, a strict role hierarchy, and a need for rapid development without sacrificing production quality.'),
      gap(80),

      h3('Project Structure'),
      ...code([
        'spacek-crm/',
        '├── backend/',
        '│   ├── src/',
        '│   │   ├── routes/          # API route handlers',
        '│   │   │   ├── auth.js',
        '│   │   │   ├── users.js',
        '│   │   │   ├── tasks.js',
        '│   │   │   ├── bookings.js',
        '│   │   │   └── departments.js',
        '│   │   ├── middleware/',
        '│   │   │   ├── auth.js      # JWT verification',
        '│   │   │   └── rbac.js      # Role-based access control',
        '│   │   ├── prisma/',
        '│   │   │   └── schema.prisma',
        '│   │   └── index.js         # Entry point',
        '│   ├── .env',
        '│   └── package.json',
        '└── frontend/',
        '    ├── index.html           # Your existing CRM HTML',
        '    ├── css/',
        '    └── js/',
        '        ├── api.js           # Centralized fetch wrapper',
        '        └── app.js           # Your existing app logic',
      ]),
      gap(120),

      h3('Initial Setup Commands'),
      ...code([
        '# 1. Initialize backend',
        'mkdir spacek-crm && cd spacek-crm',
        'mkdir backend && cd backend',
        'npm init -y',
        '',
        '# 2. Install all dependencies',
        'npm install express prisma @prisma/client bcryptjs jsonwebtoken cors dotenv helmet express-rate-limit',
        'npm install --save-dev nodemon',
        '',
        '# 3. Initialize Prisma with PostgreSQL',
        'npx prisma init --datasource-provider postgresql',
        '',
        '# 4. After writing schema.prisma, run:',
        'npx prisma migrate dev --name init',
        'npx prisma generate',
        '',
        '# 5. Seed initial data (Owner account)',
        'node src/seed.js',
      ]),
      gap(120),
      callout('Free PostgreSQL options: Railway.app gives you a free PostgreSQL database. Alternatively, use Supabase (free tier, Middle East region available). Both support Prisma out of the box.', C.tealLt, C.teal, '🗄️'),
      gap(160),
      pageBreak(),

      // ── SECTION 2: DATABASE SCHEMA ────────────────────────────────
      sectionBanner('02', 'Database Schema', 'Relational schema designed for RBAC, task assignment, and Space K event bookings'),
      gap(160),

      h2('Entity Relationship Overview'),
      body('The schema is built around 7 core tables. Foreign key relationships enforce the hierarchy: Roles → Users → Departments → Tasks → Bookings.'),
      gap(80),

      // ERD Summary table
      new Table({
        width: { size: 9360, type: WidthType.DXA },
        columnWidths: [1600, 1800, 2000, 3960],
        rows: [
          hRow([
            cell('Table', { bg: C.brand, color: C.white, bold: true, width: 1600 }),
            cell('Primary Key', { bg: C.brand, color: C.white, bold: true, width: 1800 }),
            cell('Key Relations', { bg: C.brand, color: C.white, bold: true, width: 2000 }),
            cell('Description', { bg: C.brand, color: C.white, bold: true, width: 3960 }),
          ]),
          dRow([cell('roles',       {width:1600}), cell('id (serial)',   {width:1800,bold:true}), cell('—',              {width:2000}), cell('owner, gm, team_leader, member',            {width:3960})]),
          dRow([cell('departments', {width:1600}), cell('id (serial)',   {width:1800,bold:true}), cell('—',              {width:2000}), cell('sales, hr, design, webdev, data_entry, accountant', {width:3960})]),
          dRow([cell('users',       {width:1600}), cell('id (uuid)',     {width:1800,bold:true}), cell('role_id, dept_id',{width:2000}), cell('All CRM users, hashed passwords',           {width:3960})]),
          dRow([cell('tasks',       {width:1600}), cell('id (uuid)',     {width:1800,bold:true}), cell('assigned_by, assigned_to, dept_id', {width:2000}), cell('Tasks with full assignment chain', {width:3960})]),
          dRow([cell('customers',   {width:1600}), cell('id (uuid)',     {width:1800,bold:true}), cell('—',              {width:2000}), cell('Saudi clients from spacek.co website',     {width:3960})]),
          dRow([cell('bookings',    {width:1600}), cell('id (uuid)',     {width:1800,bold:true}), cell('customer_id, assigned_sales', {width:2000}), cell('Event space booking records',    {width:3960})]),
          dRow([cell('audit_logs',  {width:1600}), cell('id (serial)',   {width:1800,bold:true}), cell('user_id',        {width:2000}), cell('Full activity trail for compliance',        {width:3960})]),
        ]
      }),
      gap(160),

      h2('Complete SQL Schema (PostgreSQL)'),
      h3('Step 1 — Create ENUM types and Roles table'),
      ...code([
        '-- ══════════════════════════════════════════════',
        '-- Space K CRM  |  PostgreSQL Schema v1.0',
        '-- ══════════════════════════════════════════════',
        '',
        '-- ENUM: User roles in the hierarchy',
        "CREATE TYPE user_role AS ENUM ('owner', 'gm', 'team_leader', 'member');",
        '',
        '-- ENUM: Task statuses',
        "CREATE TYPE task_status AS ENUM ('pending', 'in_progress', 'review', 'done', 'blocked');",
        '',
        '-- ENUM: Task priorities',
        "CREATE TYPE task_priority AS ENUM ('low', 'normal', 'high', 'urgent');",
        '',
        '-- ENUM: Booking statuses',
        "CREATE TYPE booking_status AS ENUM ('inquiry', 'proposal_sent', 'negotiating', 'confirmed', 'cancelled', 'completed');",
        '',
        '-- ENUM: Invoice statuses',
        "CREATE TYPE invoice_status AS ENUM ('draft', 'sent', 'paid', 'overdue', 'cancelled');",
      ]),
      gap(120),

      h3('Step 2 — Departments & Users'),
      ...code([
        '-- Departments table (seeded, not user-created)',
        'CREATE TABLE departments (',
        '  id          SERIAL PRIMARY KEY,',
        '  name        VARCHAR(60) UNIQUE NOT NULL,',
        '  slug        VARCHAR(40) UNIQUE NOT NULL,   -- e.g. "graphic_design"',
        '  color       VARCHAR(7)  DEFAULT \'#6D28D9\',  -- hex for UI',
        '  created_at  TIMESTAMP   DEFAULT NOW()',
        ');',
        '',
        '-- Users table (all CRM employees)',
        'CREATE TABLE users (',
        '  id             UUID        PRIMARY KEY DEFAULT gen_random_uuid(),',
        '  full_name      VARCHAR(100) NOT NULL,',
        '  email          VARCHAR(150) UNIQUE NOT NULL,',
        '  password_hash  TEXT        NOT NULL,',
        '  role           user_role   NOT NULL DEFAULT \'member\',',
        '  department_id  INTEGER     REFERENCES departments(id) ON DELETE SET NULL,',
        '  is_active      BOOLEAN     DEFAULT TRUE,',
        '  avatar_url     TEXT,',
        '  phone          VARCHAR(20),',
        '  last_login     TIMESTAMP,',
        '  created_at     TIMESTAMP   DEFAULT NOW(),',
        '  updated_at     TIMESTAMP   DEFAULT NOW()',
        ');',
        '',
        '-- Index for fast auth lookups',
        'CREATE INDEX idx_users_email ON users(email);',
        'CREATE INDEX idx_users_dept  ON users(department_id);',
      ]),
      gap(120),

      h3('Step 3 — Tasks (with Assignment Chain)'),
      ...code([
        '-- Tasks table — supports full RBAC assignment chain',
        'CREATE TABLE tasks (',
        '  id             UUID         PRIMARY KEY DEFAULT gen_random_uuid(),',
        '  title          VARCHAR(255) NOT NULL,',
        '  description    TEXT,',
        '  status         task_status  NOT NULL DEFAULT \'pending\',',
        '  priority       task_priority NOT NULL DEFAULT \'normal\',',
        '  department_id  INTEGER      REFERENCES departments(id) ON DELETE SET NULL,',
        '  assigned_by    UUID         NOT NULL REFERENCES users(id) ON DELETE RESTRICT,',
        '  assigned_to    UUID         REFERENCES users(id) ON DELETE SET NULL,',
        '  due_date       DATE,',
        '  completed_at   TIMESTAMP,',
        '  notes          TEXT,',
        '  created_at     TIMESTAMP    DEFAULT NOW(),',
        '  updated_at     TIMESTAMP    DEFAULT NOW()',
        ');',
        '',
        '-- Task comments/updates thread',
        'CREATE TABLE task_comments (',
        '  id         SERIAL    PRIMARY KEY,',
        '  task_id    UUID      NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,',
        '  user_id    UUID      NOT NULL REFERENCES users(id) ON DELETE CASCADE,',
        '  body       TEXT      NOT NULL,',
        '  created_at TIMESTAMP DEFAULT NOW()',
        ');',
        '',
        'CREATE INDEX idx_tasks_assigned_to   ON tasks(assigned_to);',
        'CREATE INDEX idx_tasks_department_id ON tasks(department_id);',
        'CREATE INDEX idx_tasks_status        ON tasks(status);',
      ]),
      gap(120),

      h3('Step 4 — Customers & Bookings'),
      ...code([
        '-- Customers (Saudi clients from spacek.co)',
        'CREATE TABLE customers (',
        '  id            UUID        PRIMARY KEY DEFAULT gen_random_uuid(),',
        '  full_name     VARCHAR(150) NOT NULL,',
        '  email         VARCHAR(150),',
        '  phone         VARCHAR(25),',
        '  city          VARCHAR(80),',
        '  source        VARCHAR(60) DEFAULT \'website\',  -- website, referral, walk-in',
        '  notes         TEXT,',
        '  created_at    TIMESTAMP   DEFAULT NOW()',
        ');',
        '',
        '-- Event space bookings',
        'CREATE TABLE bookings (',
        '  id              UUID           PRIMARY KEY DEFAULT gen_random_uuid(),',
        '  customer_id     UUID           NOT NULL REFERENCES customers(id) ON DELETE RESTRICT,',
        '  assigned_sales  UUID           REFERENCES users(id) ON DELETE SET NULL,',
        '  event_name      VARCHAR(200),',
        '  event_date      DATE,',
        '  venue           VARCHAR(150),',
        '  guests_count    INTEGER,',
        '  total_price     NUMERIC(12,2),',
        '  status          booking_status NOT NULL DEFAULT \'inquiry\',',
        '  notes           TEXT,',
        '  created_at      TIMESTAMP      DEFAULT NOW(),',
        '  updated_at      TIMESTAMP      DEFAULT NOW()',
        ');',
        '',
        '-- Invoices (linked to bookings)',
        'CREATE TABLE invoices (',
        '  id           UUID           PRIMARY KEY DEFAULT gen_random_uuid(),',
        '  booking_id   UUID           REFERENCES bookings(id) ON DELETE SET NULL,',
        '  customer_id  UUID           NOT NULL REFERENCES customers(id) ON DELETE RESTRICT,',
        '  created_by   UUID           NOT NULL REFERENCES users(id),',
        '  amount       NUMERIC(12,2)  NOT NULL,',
        '  paid_amount  NUMERIC(12,2)  DEFAULT 0,',
        '  status       invoice_status NOT NULL DEFAULT \'draft\',',
        '  due_date     DATE,',
        '  issued_at    TIMESTAMP      DEFAULT NOW()',
        ');',
        '',
        'CREATE INDEX idx_bookings_customer ON bookings(customer_id);',
        'CREATE INDEX idx_bookings_sales    ON bookings(assigned_sales);',
        'CREATE INDEX idx_bookings_status   ON bookings(status);',
      ]),
      gap(120),

      h3('Step 5 — Audit Log & Seed Data'),
      ...code([
        '-- Audit log (every important action is recorded)',
        'CREATE TABLE audit_logs (',
        '  id          SERIAL    PRIMARY KEY,',
        '  user_id     UUID      REFERENCES users(id) ON DELETE SET NULL,',
        '  action      VARCHAR(80)  NOT NULL,    -- e.g. "task.created", "booking.updated"',
        '  entity      VARCHAR(60),              -- table name',
        '  entity_id   TEXT,',
        '  metadata    JSONB,                    -- extra payload',
        '  ip_address  INET,',
        '  created_at  TIMESTAMP DEFAULT NOW()',
        ');',
        '',
        '-- ── SEED: Departments ───────────────────────────────────',
        "INSERT INTO departments (name, slug, color) VALUES",
        "  ('Graphic Design',  'graphic_design', '#DB2777'),",
        "  ('Web Developer',   'web_developer',  '#4F46E5'),",
        "  ('Data Entry',      'data_entry',     '#0284C7'),",
        "  ('Sales',           'sales',          '#EA580C'),",
        "  ('HR',              'hr',             '#0891B2'),",
        "  ('Accountant',      'accountant',     '#059669');",
        '',
        '-- ── SEED: Owner account (change password after first login!)',
        "INSERT INTO users (full_name, email, password_hash, role)",
        "VALUES ('Space K Owner', 'owner@spacek.co',",
        "        '$2b$12$REPLACE_WITH_BCRYPT_HASH', 'owner');",
      ]),
      gap(120),
      callout('Security note: Never commit real password hashes to source control. Use environment variables and run `node src/seed.js` to hash passwords via bcrypt before inserting.', C.redLt, C.red, '🔐'),
      gap(160),
      pageBreak(),

      // ── SECTION 3: BACKEND CODE ───────────────────────────────────
      sectionBanner('03', 'Backend Boilerplate', 'Node.js + Express — Authentication, RBAC middleware, and Task Assignment API'),
      gap(160),

      h2('1 — Entry Point: src/index.js'),
      ...code([
        "const express    = require('express');",
        "const cors       = require('cors');",
        "const helmet     = require('helmet');",
        "const rateLimit  = require('express-rate-limit');",
        "require('dotenv').config();",
        '',
        "const authRoutes  = require('./routes/auth');",
        "const taskRoutes  = require('./routes/tasks');",
        "const userRoutes  = require('./routes/users');",
        "const bookingRoutes = require('./routes/bookings');",
        '',
        'const app = express();',
        '',
        '// ── Security middleware ───────────────────────────────────',
        'app.use(helmet());',
        "app.use(cors({ origin: process.env.FRONTEND_URL, credentials: true }));",
        'app.use(express.json({ limit: \'10kb\' }));',
        '',
        '// ── Rate limiting ─────────────────────────────────────────',
        'const limiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 100 });',
        "app.use('/api/', limiter);",
        '',
        'const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 10 });',
        "app.use('/api/auth/login', authLimiter);  // 10 attempts / 15min",
        '',
        '// ── Routes ───────────────────────────────────────────────',
        "app.use('/api/auth',     authRoutes);",
        "app.use('/api/tasks',    taskRoutes);",
        "app.use('/api/users',    userRoutes);",
        "app.use('/api/bookings', bookingRoutes);",
        '',
        '// ── Global error handler ─────────────────────────────────',
        "app.use((err, req, res, next) => {",
        "  console.error(err.stack);",
        "  res.status(err.status || 500).json({",
        "    error: process.env.NODE_ENV === 'production'",
        "      ? 'An error occurred' : err.message",
        "  });",
        '});',
        '',
        'const PORT = process.env.PORT || 3001;',
        'app.listen(PORT, () => console.log(`Space K CRM API → port ${PORT}`));',
      ]),
      gap(160),

      h2('2 — Authentication: src/routes/auth.js'),
      ...code([
        "const router  = require('express').Router();",
        "const bcrypt  = require('bcryptjs');",
        "const jwt     = require('jsonwebtoken');",
        "const { PrismaClient } = require('@prisma/client');",
        "const prisma  = new PrismaClient();",
        '',
        '// POST /api/auth/login',
        "router.post('/login', async (req, res) => {",
        '  try {',
        '    const { email, password } = req.body;',
        '',
        '    // 1. Find user by email (include role + department)',
        '    const user = await prisma.user.findUnique({',
        "      where: { email: email.toLowerCase().trim() },",
        '      include: { department: true }',
        '    });',
        '',
        '    // 2. Validate credentials (constant-time compare)',
        '    const valid = user && await bcrypt.compare(password, user.passwordHash);',
        "    if (!valid) return res.status(401).json({ error: 'Invalid credentials' });",
        '',
        "    if (!user.isActive) return res.status(403).json({ error: 'Account suspended' });",
        '',
        '    // 3. Sign JWT (expires in 8 hours — one workday)',
        '    const token = jwt.sign(',
        "      { userId: user.id, role: user.role, departmentId: user.departmentId },",
        '      process.env.JWT_SECRET,',
        "      { expiresIn: '8h' }",
        '    );',
        '',
        '    // 4. Update last login timestamp',
        "    await prisma.user.update({ where: { id: user.id }, data: { lastLogin: new Date() } });",
        '',
        '    res.json({',
        "      token,",
        '      user: {',
        '        id: user.id, fullName: user.fullName, role: user.role,',
        '        email: user.email, department: user.department',
        '      }',
        '    });',
        '  } catch (err) { next(err); }',
        '});',
        '',
        '// POST /api/auth/logout (client just deletes the token)',
        "router.post('/logout', (req, res) => res.json({ message: 'Logged out' }));",
        '',
        'module.exports = router;',
      ]),
      gap(160),

      h2('3 — JWT Middleware: src/middleware/auth.js'),
      ...code([
        "const jwt = require('jsonwebtoken');",
        '',
        '// Attach user from JWT to every protected request',
        'function authenticate(req, res, next) {',
        "  const header = req.headers['authorization'];",
        "  const token  = header && header.split(' ')[1]; // 'Bearer <token>'",
        '',
        "  if (!token) return res.status(401).json({ error: 'No token provided' });",
        '',
        '  try {',
        '    const payload = jwt.verify(token, process.env.JWT_SECRET);',
        '    req.user = payload;   // { userId, role, departmentId }',
        '    next();',
        '  } catch {',
        "    return res.status(401).json({ error: 'Invalid or expired token' });",
        '  }',
        '}',
        '',
        'module.exports = { authenticate };',
      ]),
      gap(120),

      h2('4 — RBAC Middleware: src/middleware/rbac.js'),
      ...code([
        '// ── Role hierarchy definition ────────────────────────────',
        "const ROLE_LEVEL = { owner: 4, gm: 3, team_leader: 2, member: 1 };",
        '',
        '// requireRole("gm") — blocks anyone below GM level',
        'function requireRole(...allowedRoles) {',
        '  return (req, res, next) => {',
        '    if (!allowedRoles.includes(req.user.role)) {',
        "      return res.status(403).json({ error: 'Insufficient permissions' });",
        '    }',
        '    next();',
        '  };',
        '}',
        '',
        '// requireMinRole("team_leader") — allows that level and above',
        'function requireMinRole(minRole) {',
        '  return (req, res, next) => {',
        '    if (ROLE_LEVEL[req.user.role] < ROLE_LEVEL[minRole]) {',
        "      return res.status(403).json({ error: 'Insufficient permissions' });",
        '    }',
        '    next();',
        '  };',
        '}',
        '',
        '// ownDeptOnly — team_leaders can only see their department',
        'function ownDeptOnly(req, res, next) {',
        "  if (['owner','gm'].includes(req.user.role)) return next();",
        '  if (req.params.deptId && req.params.deptId !== String(req.user.departmentId)) {',
        "    return res.status(403).json({ error: 'Cannot access other departments' });",
        '  }',
        '  next();',
        '}',
        '',
        'module.exports = { requireRole, requireMinRole, ownDeptOnly };',
      ]),
      gap(160),

      h2('5 — Task Assignment API: src/routes/tasks.js'),
      ...code([
        "const router  = require('express').Router();",
        "const { PrismaClient } = require('@prisma/client');",
        "const { authenticate } = require('../middleware/auth');",
        "const { requireMinRole } = require('../middleware/rbac');",
        'const prisma  = new PrismaClient();',
        '',
        '// All task routes require authentication',
        'router.use(authenticate);',
        '',
        '// ─────────────────────────────────────────────────────────',
        '// GET /api/tasks  —  Fetch tasks based on role',
        '// ─────────────────────────────────────────────────────────',
        "router.get('/', async (req, res, next) => {",
        '  try {',
        "    const { role, userId, departmentId } = req.user;",
        '    let whereClause = {};',
        '',
        "    if (role === 'owner' || role === 'gm') {",
        '      whereClause = {};                           // See everything',
        "    } else if (role === 'team_leader') {",
        '      whereClause = { departmentId };             // Own dept only',
        '    } else {',
        "      whereClause = { assignedTo: userId };       // Own tasks only",
        '    }',
        '',
        '    const tasks = await prisma.task.findMany({',
        '      where: whereClause,',
        '      include: {',
        "        assignedByUser: { select: { id:true, fullName:true } },",
        "        assignedToUser: { select: { id:true, fullName:true } },",
        '        department: true,',
        '        comments: { include: { user: { select: { fullName:true } } } }',
        '      },',
        "      orderBy: [{ priority: 'desc' }, { dueDate: 'asc' }]",
        '    });',
        '    res.json(tasks);',
        '  } catch (err) { next(err); }',
        '});',
        '',
        '// ─────────────────────────────────────────────────────────',
        '// POST /api/tasks  —  Create and assign a task',
        '// Only owner, gm, and team_leaders can assign tasks',
        '// ─────────────────────────────────────────────────────────',
        "router.post('/', requireMinRole('team_leader'), async (req, res, next) => {",
        '  try {',
        '    const { title, description, assignedTo,',
        '            departmentId, priority, dueDate } = req.body;',
        '',
        '    // ── Assignment rules ──────────────────────────────────',
        "    if (req.user.role === 'team_leader') {",
        '      // Team leaders can only assign within their own department',
        '      const target = await prisma.user.findUnique({',
        "        where: { id: assignedTo }, select: { departmentId: true }",
        '      });',
        '      if (target?.departmentId !== req.user.departmentId) {',
        "        return res.status(403).json({ error: 'Cannot assign outside your department' });",
        '      }',
        '    }',
        '',
        '    const task = await prisma.task.create({',
        '      data: {',
        '        title, description, priority: priority || \'normal\',',
        '        departmentId, dueDate: dueDate ? new Date(dueDate) : null,',
        '        assignedBy: req.user.userId,',
        '        assignedTo: assignedTo || null,',
        '      },',
        '      include: { assignedToUser: true, department: true }',
        '    });',
        '',
        '    // ── Audit log ─────────────────────────────────────────',
        '    await prisma.auditLog.create({ data: {',
        "      userId: req.user.userId, action: 'task.created',",
        "      entity: 'tasks', entityId: task.id, ipAddress: req.ip,",
        '      metadata: { title, assignedTo, priority }',
        '    }});',
        '',
        '    res.status(201).json(task);',
        '  } catch (err) { next(err); }',
        '});',
        '',
        '// PATCH /api/tasks/:id  —  Update status (any assignee can update)',
        "router.patch('/:id', async (req, res, next) => {",
        '  try {',
        '    const task = await prisma.task.findUnique({ where: { id: req.params.id } });',
        "    if (!task) return res.status(404).json({ error: 'Task not found' });",
        '',
        '    // Members can only update tasks assigned to them',
        "    const isMember = req.user.role === 'member';",
        '    const isAssignee = task.assignedTo === req.user.userId;',
        "    if (isMember && !isAssignee) return res.status(403).json({ error: 'Not your task' });",
        '',
        '    const updated = await prisma.task.update({',
        '      where: { id: req.params.id },',
        '      data: { ...req.body, updatedAt: new Date() }',
        '    });',
        '    res.json(updated);',
        '  } catch (err) { next(err); }',
        '});',
        '',
        '// DELETE /api/tasks/:id  —  Owner, GM, or assigning team leader only',
        "router.delete('/:id', requireMinRole('team_leader'), async (req, res, next) => {",
        '  try {',
        '    await prisma.task.delete({ where: { id: req.params.id } });',
        '    res.json({ success: true });',
        '  } catch (err) { next(err); }',
        '});',
        '',
        'module.exports = router;',
      ]),
      gap(120),
      callout('Assignment Flow: Owner/GM can assign to any user. Team Leaders can only assign within their own department. Members only see and update their own tasks.', C.amberLt, C.amber, '⚡'),
      gap(160),
      pageBreak(),

      // ── SECTION 4: FRONTEND INTEGRATION ──────────────────────────
      sectionBanner('04', 'Frontend Integration', 'Connecting your existing HTML/JS CRM to the backend with fetch/AJAX'),
      gap(160),

      h2('1 — Central API Client: js/api.js'),
      body('Create one shared module that all your HTML pages import. This handles auth tokens, errors, and base URL in one place.'),
      gap(80),
      ...code([
        "// js/api.js  —  Import this in every HTML file",
        '',
        "const API_BASE = 'https://your-api.railway.app/api';  // ← change this",
        '',
        '// ── Token helpers ─────────────────────────────────────────',
        "const getToken = ()   => localStorage.getItem('spacek_token');",
        "const getUser  = ()   => JSON.parse(localStorage.getItem('spacek_user') || 'null');",
        "const setAuth  = (t, u) => {",
        "  localStorage.setItem('spacek_token', t);",
        "  localStorage.setItem('spacek_user', JSON.stringify(u));",
        "};",
        "const clearAuth = () => {",
        "  localStorage.removeItem('spacek_token');",
        "  localStorage.removeItem('spacek_user');",
        "};",
        '',
        '// ── Core fetch wrapper ────────────────────────────────────',
        'async function apiRequest(path, options = {}) {',
        '  const token = getToken();',
        '  const res = await fetch(`${API_BASE}${path}`, {',
        '    ...options,',
        "    headers: {",
        "      'Content-Type': 'application/json',",
        "      ...(token ? { 'Authorization': `Bearer ${token}` } : {}),",
        '      ...options.headers',
        '    },',
        '    body: options.body ? JSON.stringify(options.body) : undefined',
        '  });',
        '',
        "  if (res.status === 401) { clearAuth(); window.location.href = '/login.html'; return; }",
        '  if (!res.ok) { const e = await res.json(); throw new Error(e.error || \'Request failed\'); }',
        '  return res.json();',
        '}',
        '',
        '// ── Auth ─────────────────────────────────────────────────',
        'async function login(email, password) {',
        "  const data = await apiRequest('/auth/login', { method: 'POST', body: { email, password } });",
        "  setAuth(data.token, data.user);",
        '  return data.user;',
        '}',
        '',
        '// ── Tasks ────────────────────────────────────────────────',
        "const getTasks     = ()         => apiRequest('/tasks');",
        "const createTask   = (data)     => apiRequest('/tasks',        { method: 'POST',   body: data });",
        "const updateTask   = (id, data) => apiRequest(`/tasks/${id}`,  { method: 'PATCH',  body: data });",
        "const deleteTask   = (id)       => apiRequest(`/tasks/${id}`,  { method: 'DELETE' });",
        '',
        '// ── Customers / Bookings ─────────────────────────────────',
        "const getBookings    = ()     => apiRequest('/bookings');",
        "const createBooking  = (data) => apiRequest('/bookings', { method: 'POST', body: data });",
        '',
        '// ── Users (for task assignment dropdowns) ────────────────',
        "const getUsers       = ()     => apiRequest('/users');",
        '',
        'window.API = { login, getToken, getUser, clearAuth, getTasks, createTask, updateTask, deleteTask, getBookings, createBooking, getUsers };',
      ]),
      gap(160),

      h2('2 — Login Form Integration'),
      body('Replace the static login in your HTML with this pattern:'),
      gap(80),
      ...code([
        '<!-- login.html -->',
        '<form id="login-form">',
        '  <input type="email"    id="email"    placeholder="Work email" required>',
        '  <input type="password" id="password" placeholder="Password"   required>',
        '  <button type="submit">Sign in</button>',
        '  <p id="login-error" style="color:red;display:none"></p>',
        '</form>',
        '',
        '<script src="js/api.js"></script>',
        '<script>',
        '  // Redirect if already logged in',
        "  if (API.getToken()) window.location.href = '/index.html';",
        '',
        "  document.getElementById('login-form').addEventListener('submit', async (e) => {",
        '    e.preventDefault();',
        "    const email    = document.getElementById('email').value;",
        "    const password = document.getElementById('password').value;",
        "    const errEl    = document.getElementById('login-error');",
        '',
        '    try {',
        "      const user = await API.login(email, password);",
        '',
        '      // Redirect based on role',
        "      const redirectMap = { owner: '/dashboard.html', gm: '/dashboard.html',",
        "        team_leader: '/team.html', member: '/my-tasks.html' };",
        "      window.location.href = redirectMap[user.role] || '/index.html';",
        '    } catch (err) {',
        "      errEl.textContent = err.message;",
        "      errEl.style.display = 'block';",
        '    }',
        '  });',
        '</script>',
      ]),
      gap(160),

      h2('3 — Loading Tasks Dynamically'),
      body('Replace your hardcoded tasks array with a real API call:'),
      gap(80),
      ...code([
        '<script src="js/api.js"></script>',
        '<script>',
        '  // Guard: redirect to login if no token',
        "  if (!API.getToken()) window.location.href = '/login.html';",
        '',
        '  const user = API.getUser();',
        '',
        '  async function loadTasks() {',
        "    const tbody = document.getElementById('tasks-body');",
        "    tbody.innerHTML = '<tr><td colspan=\"5\">Loading...</td></tr>';",
        '',
        '    try {',
        '      const tasks = await API.getTasks();',
        '      renderTasks(tasks);       // ← your existing renderTasks() function',
        '    } catch (err) {',
        "      tbody.innerHTML = `<tr><td colspan=\"5\" style=\"color:red\">${err.message}</td></tr>`;",
        '    }',
        '  }',
        '',
        '  // ── Assign task form ─────────────────────────────────────',
        "  document.getElementById('task-form').addEventListener('submit', async (e) => {",
        '    e.preventDefault();',
        '    try {',
        '      await API.createTask({',
        "        title:        document.getElementById('t-title').value,",
        "        assignedTo:   document.getElementById('t-assigned-to').value,",
        "        departmentId: document.getElementById('t-dept').value,",
        "        priority:     document.getElementById('t-priority').value,",
        "        dueDate:      document.getElementById('t-due').value,",
        '      });',
        "      document.getElementById('task-modal').style.display = 'none';",
        "      loadTasks();  // Refresh list",
        '    } catch (err) { alert(err.message); }',
        '  });',
        '',
        '  // Load users for assignment dropdown (if role allows)',
        "  if (['owner','gm','team_leader'].includes(user.role)) {",
        '    API.getUsers().then(users => {',
        "      const sel = document.getElementById('t-assigned-to');",
        "      users.forEach(u => sel.insertAdjacentHTML('beforeend',",
        "        `<option value=\"${u.id}\">${u.fullName} (${u.department?.name})</option>`",
        '      ));',
        '    });',
        '  }',
        '',
        '  loadTasks();',
        '</script>',
      ]),
      gap(160),

      h2('4 — Environment Variables (.env)'),
      body('Create this file in your backend root — never commit it to git:'),
      gap(80),
      ...code([
        '# .env  (backend root)',
        'DATABASE_URL="postgresql://user:password@host:5432/spacek_crm"',
        '',
        '# Generate with: node -e "console.log(require(\'crypto\').randomBytes(64).toString(\'hex\'))"',
        'JWT_SECRET="your_super_secret_64_char_random_string_here"',
        '',
        'NODE_ENV="development"',
        'PORT=3001',
        'FRONTEND_URL="http://localhost:5500"   # Your HTML frontend dev server',
      ]),
      gap(120),

      h2('5 — Quick Reference: API Endpoints'),
      gap(80),
      new Table({
        width: { size: 9360, type: WidthType.DXA },
        columnWidths: [1200, 2560, 1800, 3800],
        rows: [
          hRow([
            cell('Method', { bg: C.brand, color: C.white, bold: true, width: 1200 }),
            cell('Endpoint', { bg: C.brand, color: C.white, bold: true, width: 2560 }),
            cell('Roles Allowed', { bg: C.brand, color: C.white, bold: true, width: 1800 }),
            cell('Description', { bg: C.brand, color: C.white, bold: true, width: 3800 }),
          ]),
          dRow([cell('POST',{width:1200}), cell('POST /api/auth/login',{width:2560}),     cell('Public',{width:1800}),                     cell('Login, returns JWT token',{width:3800})]),
          dRow([cell('GET', {width:1200}), cell('GET /api/tasks',{width:2560}),            cell('All (filtered by role)',{width:1800}),       cell('Fetch tasks (role-scoped)',{width:3800})]),
          dRow([cell('POST',{width:1200}), cell('POST /api/tasks',{width:2560}),           cell('Owner, GM, Leader',{width:1800}),            cell('Create and assign a task',{width:3800})]),
          dRow([cell('PATCH',{width:1200}),cell('PATCH /api/tasks/:id',{width:2560}),      cell('All (own tasks for members)',{width:1800}),  cell('Update task fields or status',{width:3800})]),
          dRow([cell('DELETE',{width:1200}),cell('DELETE /api/tasks/:id',{width:2560}),    cell('Owner, GM, Leader',{width:1800}),            cell('Delete a task',{width:3800})]),
          dRow([cell('GET', {width:1200}), cell('GET /api/users',{width:2560}),            cell('Owner, GM, Leader',{width:1800}),            cell('List users for dropdowns',{width:3800})]),
          dRow([cell('POST',{width:1200}), cell('POST /api/users',{width:2560}),           cell('Owner only',{width:1800}),                   cell('Create new employee account',{width:3800})]),
          dRow([cell('GET', {width:1200}), cell('GET /api/bookings',{width:2560}),         cell('Owner, GM, Sales',{width:1800}),             cell('All event bookings',{width:3800})]),
          dRow([cell('POST',{width:1200}), cell('POST /api/bookings',{width:2560}),        cell('Sales, Owner, GM',{width:1800}),             cell('Create a new booking',{width:3800})]),
          dRow([cell('GET', {width:1200}), cell('GET /api/bookings/:id',{width:2560}),     cell('Owner, GM, Sales (own)',{width:1800}),        cell('Single booking details',{width:3800})]),
        ]
      }),
      gap(160),

      h2('6 — Deployment Checklist'),
      ...['Add DATABASE_URL and JWT_SECRET to your hosting environment variables',
          'Run: npx prisma migrate deploy (not dev) in production',
          'Run: node src/seed.js to create the Owner account once',
          'Set FRONTEND_URL in .env to your actual domain (spacek.co or crm subdomain)',
          'Enable HTTPS — Railway and Render provide this automatically',
          'Change the Owner default password immediately after first login',
          'Add .env to your .gitignore before first commit',
          'Set up daily database backups (Railway/Render/Supabase all have auto-backups)',
         ].map((t, i) => numbered(`${t}`, 0)),
      gap(120),
      callout('Recommended: Deploy backend to Railway.app (free tier, connects to PostgreSQL in one click). Serve your frontend HTML files via Netlify or Cloudflare Pages — both are free and deploy from GitHub.', C.greenLt, C.green, '🚀'),
      gap(80),

    ]
  }]
});

Packer.toBuffer(doc).then(buf => {
  fs.writeFileSync('SpaceK_CRM_Architecture_Guide.docx', buf);
  console.log('Done');
});
