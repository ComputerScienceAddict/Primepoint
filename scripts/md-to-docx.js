const fs = require("fs");
const path = require("path");
const {
  Document,
  Packer,
  Paragraph,
  TextRun,
  Table,
  TableRow,
  TableCell,
  HeadingLevel,
  AlignmentType,
  BorderStyle,
  convertInchesToTwip,
} = require("docx");

const mdPath = path.join(__dirname, "..", "SEO-IMPROVEMENTS-DOCUMENT.md");
const outPath = path.join(__dirname, "..", "SEO-IMPROVEMENTS-DOCUMENT.docx");

const md = fs.readFileSync(mdPath, "utf8");

function parseMarkdownToElements(md) {
  const lines = md.split("\n");
  const elements = [];
  let i = 0;
  let inTable = false;
  let tableRows = [];
  let tableHeaders = null;

  while (i < lines.length) {
    const line = lines[i];
    const next = lines[i + 1];

    if (line.startsWith("# ")) {
      elements.push(new Paragraph({ text: line.slice(2), heading: HeadingLevel.TITLE, spacing: { after: 200 } }));
      i++;
      continue;
    }
    if (line.startsWith("## ")) {
      elements.push(new Paragraph({ text: line.slice(3), heading: HeadingLevel.HEADING_1, spacing: { before: 280, after: 120 } }));
      i++;
      continue;
    }
    if (line.startsWith("### ")) {
      elements.push(new Paragraph({ text: line.slice(4), heading: HeadingLevel.HEADING_2, spacing: { before: 200, after: 100 } }));
      i++;
      continue;
    }
    if (line.match(/^\|.+\|$/) && line.includes("---")) {
      i++;
      continue;
    }
    if (line.match(/^\|.+\|$/)) {
      const cells = line.split("|").filter(Boolean).map((c) => c.trim());
      if (!inTable) {
        tableHeaders = cells;
        tableRows = [];
        inTable = true;
      }
      tableRows.push(cells);
      i++;
      continue;
    } else {
      if (inTable && tableHeaders && tableRows.length > 0) {
        const table = new Table({
          rows: [
            new TableRow({
              children: tableHeaders.map(
                (h) => new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: h, bold: true })] })] })
              ),
            }),
            ...tableRows.map(
              (row) =>
                new TableRow({
                  children: row.map((cell) => new TableCell({ children: [new Paragraph({ text: cell })] })),
                })
            ),
          ],
          width: { size: 100, type: "PERCENTAGE" },
        });
        elements.push(table);
        elements.push(new Paragraph({ text: "", spacing: { after: 120 } }));
        inTable = false;
        tableRows = [];
        tableHeaders = null;
      }
      inTable = false;
    }

    if (line.startsWith("---")) {
      i++;
      continue;
    }
    if (line.startsWith("- ") && !line.startsWith("- **")) {
      elements.push(new Paragraph({ text: line.slice(2), bullet: { level: 0 }, spacing: { after: 60 } }));
      i++;
      continue;
    }
    if (line.startsWith("- **")) {
      const match = line.slice(2).match(/\*\*(.+?)\*\*[:\s]*(.*)/);
      const text = match ? `${match[1]}: ${match[2]}` : line.slice(2);
      elements.push(new Paragraph({ text, bullet: { level: 0 }, spacing: { after: 60 } }));
      i++;
      continue;
    }
    if (line.trim() === "") {
      elements.push(new Paragraph({ text: "", spacing: { after: 80 } }));
      i++;
      continue;
    }
    const trimmed = line.trim();
    if (trimmed) {
      const runs = [];
      let rest = trimmed;
      while (rest.length > 0) {
        const boldMatch = rest.match(/\*\*(.+?)\*\*/);
        const linkMatch = rest.match(/\[([^\]]+)\]\(([^)]+)\)/);
        if (boldMatch && (linkMatch === null || rest.indexOf(boldMatch[0]) < rest.indexOf(linkMatch[0]))) {
          const before = rest.slice(0, rest.indexOf(boldMatch[0]));
          if (before) runs.push(new TextRun({ text: before }));
          runs.push(new TextRun({ text: boldMatch[1], bold: true }));
          rest = rest.slice(rest.indexOf(boldMatch[0]) + boldMatch[0].length);
        } else if (linkMatch) {
          const before = rest.slice(0, rest.indexOf(linkMatch[0]));
          if (before) runs.push(new TextRun({ text: before }));
          runs.push(new TextRun({ text: linkMatch[1], style: "Hyperlink" }));
          rest = rest.slice(rest.indexOf(linkMatch[0]) + linkMatch[0].length);
        } else {
          runs.push(new TextRun({ text: rest }));
          rest = "";
        }
      }
      elements.push(new Paragraph({ children: runs, spacing: { after: 100 } }));
    }
    i++;
  }

  if (inTable && tableHeaders && tableRows.length > 0) {
    const table = new Table({
      rows: [
        new TableRow({
          children: tableHeaders.map(
            (h) => new TableCell({ children: [new Paragraph({ children: [new TextRun({ text: h, bold: true })] })] })
          ),
        }),
        ...tableRows.map(
          (row) =>
            new TableRow({
              children: row.map((cell) => new TableCell({ children: [new Paragraph({ text: cell })] })),
            })
        ),
      ],
      width: { size: 100, type: "PERCENTAGE" },
    });
    elements.push(table);
  }

  return elements;
}

const children = parseMarkdownToElements(md);

const doc = new Document({
  sections: [
    {
      properties: {},
      children,
    },
  ],
});

Packer.toBuffer(doc).then((buffer) => {
  fs.writeFileSync(outPath, buffer);
  console.log("Created:", outPath);
});
