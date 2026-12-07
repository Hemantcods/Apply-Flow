from docx import Document
from copy import deepcopy
import json
import sys

def replace_paragraph_text(paragraph, new_text):
    if not paragraph.runs:
        paragraph.add_run(new_text)
        return

    paragraph.runs[0].text = new_text

    for run in paragraph.runs[1:]:
        run.text = ""


def update_summary(doc, new_summary):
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


def update_skills(doc, skill_updates):
    paragraphs = doc.paragraphs

    skills_start = None

    for i, para in enumerate(paragraphs):
        if "TECHNICAL SKILLS" in para.text.upper():
            skills_start = i
            break

    if skills_start is None:
        return

    for para in paragraphs[skills_start:]:

        text = para.text.strip()

        for label, value in skill_updates.items():

            if text.startswith(label):

                runs = para.runs

                if len(runs) >= 2:
                    runs[1].text = value

                    for extra in runs[2:]:
                        extra.text = ""

                else:
                    para.text = f"{label}{value}"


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

    with open(updates_path, "r") as f:
        updates = json.load(f)

    update_resume(
        input_docx=input_path,
        output_docx=output_path,
        summary=updates.get("summary", ""),
        skills=updates.get("skills", {}),
        project_bullets=updates.get("project_bullets", {})
    )

    print(output_path)