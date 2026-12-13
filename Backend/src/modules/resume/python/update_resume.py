from docx import Document
from docx.enum.table import WD_ROW_HEIGHT_RULE
from docx.oxml.ns import qn
from docx.shared import Twips
from copy import deepcopy
import json
import re
import sys

# 1 twip = 1/20 pt, and 1 pt = 12700 EMU, so 1 twip = 635 EMU.
EMU_PER_TWIP = 635


def replace_paragraph_text(paragraph, new_text):
    """Replace a paragraph's text while keeping the first run's formatting."""
    if not paragraph.runs:
        paragraph.add_run(new_text)
        return

    paragraph.runs[0].text = new_text

    for run in paragraph.runs[1:]:
        run.text = ""


def replace_text_after_label(paragraph, new_text):
    """Keep the label in run 0 and replace the value that follows it."""
    if len(paragraph.runs) < 2:
        paragraph.add_run(new_text)
        return

    paragraph.runs[1].text = new_text

    for run in paragraph.runs[2:]:
        run.text = ""


def update_summary(doc, new_summary):
    if not new_summary:
        return

    paragraphs = doc.paragraphs

    for i, para in enumerate(paragraphs):
        if "SUMMARY" in para.text.upper():

            for j in range(i + 1, len(paragraphs)):
                if paragraphs[j].text.strip():
                    replace_paragraph_text(
                        paragraphs[j],
                        new_summary
                    )
                    return


def _normalise(value):
    """Lowercase alphanumeric key so labels match regardless of punctuation."""
    return re.sub(r"[^A-Z0-9]+", "", str(value).upper())


def _skill_text(value):
    """Render a skill value as a bullet-separated, wrap-friendly string."""
    if isinstance(value, (list, tuple)):
        items = [str(item).strip() for item in value]
    else:
        items = [item.strip() for item in re.split(r"[,;•\n]+", str(value))]

    items = [item for item in items if item]
    return " • ".join(items)


def _content_width_twips(doc):
    """Usable text width of the section, in twips."""
    section = doc.sections[0]
    width = section.page_width
    left = section.left_margin or 0
    right = section.right_margin or 0

    if width:
        twips = int((width - left - right) / EMU_PER_TWIP)
        if twips > 0:
            return twips

    # A4 with 1" margins, used only if the section has no explicit size.
    return 9026


def normalise_table_geometry(table, doc):
    """Give the skills table a consistent, real grid.

    The template declares ``tblW``/``tcW`` as percentages but leaves
    ``tblGrid`` columns at 100 twips. Word autofits around that, but Google
    Docs, LibreOffice and PDF converters honour the grid, collapsing the table
    to a thin strip where the text is invisible. Writing matching dxa widths
    (and a fixed layout) keeps every renderer consistent.
    """
    columns = len(table.columns) or 1
    column_twips = max(1, _content_width_twips(doc) // columns)

    # Fixed layout keeps every renderer on the same grid.
    table.autofit = False

    for index in range(columns):
        table.columns[index].width = Twips(column_twips)

    for row in table.rows:
        for cell in row.cells:
            cell.width = Twips(column_twips)

    # Keep the table width in sync with the grid when it is already declared.
    tbl_w = table._tbl.tblPr.find(qn("w:tblW"))
    if tbl_w is not None:
        tbl_w.set(qn("w:type"), "dxa")
        tbl_w.set(qn("w:w"), str(column_twips * columns))


def allow_rows_to_grow(table):
    """Stop ``hRule="exact"`` from clipping content that needs more height."""
    for row in table.rows:
        tr_height = row._tr.get_or_add_trPr().get_or_add_trHeight()
        tr_height.hRule = WD_ROW_HEIGHT_RULE.AT_LEAST

        if tr_height.val is None:
            tr_height.val = Twips(0)


def find_skills_table(doc):
    """Return the table directly under the TECHNICAL SKILLS heading."""
    body = doc.element.body
    seen_heading = False

    for child in body.iterchildren():
        if child.tag == qn("w:p"):
            text = "".join(
                node.text or "" for node in child.iter(qn("w:t"))
            )
            if "TECHNICAL SKILLS" in text.upper():
                seen_heading = True
                continue

        if seen_heading and child.tag == qn("w:tbl"):
            for table in doc.tables:
                if table._tbl is child:
                    return table
            return None

    return doc.tables[0] if doc.tables else None


def update_skills(doc, skill_updates):
    # Repair the table layout every time, even if the model returned no skills.
    table = find_skills_table(doc)
    if table is not None:
        normalise_table_geometry(table, doc)
        allow_rows_to_grow(table)

    wanted = {}
    for label, value in skill_updates.items():
        text = _skill_text(value)
        if text:
            wanted[_normalise(label)] = text

    if table is None or not wanted:
        return

    # python-docx's ``doc.paragraphs`` skips table cells, so the skills have to
    # be located through ``doc.tables`` instead.
    for row in table.rows:
        for cell in row.cells:
            paragraphs = cell.paragraphs
            label_index = next(
                (i for i, para in enumerate(paragraphs) if para.text.strip()),
                None
            )

            if label_index is None:
                continue

            label_key = _normalise(paragraphs[label_index].text)
            matched = None

            for key in wanted:
                if not key:
                    continue
                if (
                    label_key == key
                    or label_key.startswith(key)
                    or key.startswith(label_key)
                ):
                    matched = key
                    break

            if matched is None:
                continue

            value_paragraph = next(
                (
                    para
                    for para in paragraphs[label_index + 1:]
                    if para.text.strip()
                ),
                None
            )

            if value_paragraph is not None:
                replace_paragraph_text(value_paragraph, wanted[matched])
            elif label_index + 1 < len(paragraphs):
                replace_paragraph_text(
                    paragraphs[label_index + 1],
                    wanted[matched]
                )
            else:
                replace_text_after_label(
                    paragraphs[label_index],
                    wanted[matched]
                )


def add_project_bullets(
    doc,
    project_name,
    new_bullets
):
    paragraphs = doc.paragraphs

    project_index = None

    for i, para in enumerate(paragraphs):

        if project_name.lower() in para.text.lower():
            project_index = i
            break

    if project_index is None:
        print(f"Project not found: {project_name}")
        return

    template_bullet = None
    insert_after = None

    for i in range(project_index + 1, len(paragraphs)):

        para = paragraphs[i]

        style_name = para.style.name if para.style else ""

        if style_name == "List Paragraph":
            template_bullet = para
            insert_after = para._element

        elif (
            para.text.strip()
            and style_name != "List Paragraph"
            and template_bullet
        ):
            break

    if template_bullet is None:
        print(f"No bullets found in {project_name}")
        return

    for bullet in new_bullets:

        new_para_xml = deepcopy(
            template_bullet._element
        )

        for child in list(new_para_xml):
            if child.tag.endswith("r"):
                new_para_xml.remove(child)

        run_xml = deepcopy(
            template_bullet.runs[0]._element
        )

        for child in list(run_xml):
            if child.tag.endswith("t"):
                child.text = bullet

        new_para_xml.append(run_xml)

        insert_after.addnext(new_para_xml)
        insert_after = new_para_xml


def update_resume(
    input_docx,
    output_docx,
    summary,
    skills,
    project_bullets
):
    doc = Document(input_docx)

    update_summary(doc, summary)

    update_skills(doc, skills)

    for project, bullets in project_bullets.items():
        add_project_bullets(
            doc,
            project,
            bullets
        )

    doc.save(output_docx)

    print(
        f"Updated resume saved to {output_docx}"
    )


if __name__ == "__main__":
    input_path = sys.argv[1]
    output_path = sys.argv[2]
    updates_path = sys.argv[3]

    with open(updates_path, "r", encoding="utf-8-sig") as f:
        updates = json.load(f)

    update_resume(
        input_docx=input_path,
        output_docx=output_path,
        summary=updates.get("summary", ""),
        skills=updates.get("skills", {}),
        project_bullets=updates.get("project_bullets", {})
    )

    print(output_path)
