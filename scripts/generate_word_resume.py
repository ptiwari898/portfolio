from docx import Document
from docx.shared import Pt, Inches, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH

def create_resume():
    doc = Document()
    
    # Set narrow margins
    sections = doc.sections
    for section in sections:
        section.top_margin = Inches(0.5)
        section.bottom_margin = Inches(0.5)
        section.left_margin = Inches(0.75)
        section.right_margin = Inches(0.75)

    # Style configuration
    style = doc.styles['Normal']
    font = style.font
    font.name = 'Arial'
    font.size = Pt(10.5)

    # Header
    name = doc.add_paragraph()
    name_run = name.add_run('Pawan Tiwari')
    name_run.bold = True
    name_run.font.size = Pt(24)
    name.alignment = WD_ALIGN_PARAGRAPH.LEFT
    
    subtitle = doc.add_paragraph('Web Developer & Educator')
    subtitle.runs[0].font.size = Pt(12)
    subtitle.runs[0].font.color.rgb = RGBColor(85, 85, 85)
    subtitle.paragraph_format.space_after = Pt(4)

    contact = doc.add_paragraph()
    contact.add_run('Bhopal, Madhya Pradesh | (+91) 82690-11218 | ')
    contact.add_run('ptiwari898@gmail.com').underline = True
    contact.paragraph_format.space_after = Pt(2)
    
    links = doc.add_paragraph()
    links.add_run('Portfolio: ptiwari898.github.io/portfolio | ').bold = True
    links.add_run('linkedin.com/in/pawantiwari- | github.com/ptiwari898')
    links.paragraph_format.space_after = Pt(12)
    
    # Summary
    doc.add_heading('SUMMARY', level=1).runs[0].font.size = Pt(11)
    summary = doc.add_paragraph('Dedicated Web Developer and Educator with a strong foundation in front-end technologies, back-end development, and computer science instruction. Proven ability to work effectively in both self-directed and collaborative environments. Experienced in academic administration and passionate about leveraging technical skills to build digital solutions and mentor the next generation of developers.')
    summary.paragraph_format.space_after = Pt(12)

    # Experience
    doc.add_heading('WORK EXPERIENCE', level=1).runs[0].font.size = Pt(11)

    def add_job(title, company, date, bullets):
        p = doc.add_paragraph()
        run = p.add_run(f'{title}')
        run.bold = True
        p.add_run(f' | {company}').italic = True
        
        # Add date right-aligned (using simplified tab approach for robustness)
        p.add_run(f'\t{date}')
        p.paragraph_format.tab_stops.add_tab_stop(Inches(7), 2) # Right align tab
        
        for bullet in bullets:
            bp = doc.add_paragraph(bullet, style='List Bullet')
            bp.paragraph_format.space_after = Pt(1)

    add_job('Assistant Professor', 'Sagar Institute of Research and Technology, Bhopal', 'April 2025 – Present', [
        'Exam Cell Management: Coordinate logistics for university examinations, including creating and managing seating arrangements for 1,200+ students.',
        'Administrative Reporting: Responsible for DTE (Directorate of Technical Education) reporting, ensuring accurate data submission and compliance.',
        'Documentation: Maintain high-quality academic and administrative documentation.',
        'Conduct comprehensive laboratory sessions and guide students in practical applications of Linux and Java.'
    ])

    add_job('Lab Staff', 'Sagar Institute of Research and Technology, Bhopal', 'August 2023 – March 2025', [
        'Facilitated practical labs and provided technical instruction for Linux, Java, Python Programming, and DBMS.',
        'Assisted students with debugging code and understanding core programming concepts.'
    ])

    add_job('Freelance Front-End Developer', 'Remote / Bhopal', 'October 2021 – December 2022', [
        'Developed and maintained website content, ensuring accuracy of information, optimal functionality, and high-quality user experience.',
        'Implemented responsive web designs for mobile and desktop devices using HTML5, CSS3, JavaScript, and the Bootstrap framework.',
        'Designed and iterated on interactive prototypes using Adobe XD.'
    ])

    add_job('US IT Recruiter', 'Caresoft Inc., Bhopal', 'December 2020 – March 2021', [
        'Managed the full-cycle online recruiting system to post, track, schedule, & process candidates.',
        'Facilitated and coordinated interviews between candidates and facility leadership.'
    ])

    add_job('2D/3D Animator', 'Praadis Technologies Inc., Bhopal', 'May 2019 – October 2019', [
        'Created engaging motion graphics and 3D content to support various digital media projects.',
        'Utilized Adobe Photoshop and After Effects to design and edit high-quality visual assets.'
    ])

    # Projects
    doc.add_heading('KEY PROJECTS', level=1).runs[0].font.size = Pt(11)
    
    p = doc.add_paragraph()
    p.add_run('GPT-3 Informational Website').bold = True
    doc.add_paragraph('Developed a responsive single-page application (SPA) using React.js, HTML, CSS, and JavaScript. Focused on clean code architecture and modern UI/UX principles.')
    
    p = doc.add_paragraph()
    p.add_run('Miranda Animation Project').bold = True
    doc.add_paragraph('Built an immersive, animation-heavy single-page website optimized for desktop viewing. Integrated GSAP for advanced animations and Locomotive Scroll.')

    # Education
    doc.add_heading('EDUCATION', level=1).runs[0].font.size = Pt(11)
    
    def add_edu(degree, school, details):
        p = doc.add_paragraph()
        p.add_run(degree).bold = True
        p.add_run(f' | {school}')
        p.add_run(f'\t{details}')
        p.paragraph_format.tab_stops.add_tab_stop(Inches(7), 2)

    add_edu('Master of Technology (M.Tech) in Computer Science', 'RGPV, Bhopal', '2025 | CGPA: 8.86')
    add_edu('Bachelor of Engineering (Computer Science)', 'RGPV, Bhopal', '2019 | CGPA: 7.2')
    add_edu('Higher Secondary Certificate (12th Grade)', 'MP Board', '2015 | 47%')
    add_edu('Secondary School Certificate (10th Grade)', 'CBSE Board', '2012 | CGPA: 5.4')

    # Skills
    doc.add_heading('TECHNICAL SKILLS', level=1).runs[0].font.size = Pt(11)
    skills = doc.add_paragraph()
    skills.add_run('Front-End: ').bold = True
    skills.add_run('HTML5, CSS3, JavaScript, React.js, Bootstrap, GSAP (GreenSock), Locomotive Scroll.\n')
    skills.add_run('Back-End: ').bold = True
    skills.add_run('Node.js, SQL, MySQL, Python, Java.\n')
    skills.add_run('Tools & Design: ').bold = True
    skills.add_run('Linux, Adobe XD, Figma, Adobe Photoshop, Adobe After Effects.\n')
    skills.add_run('Languages: ').bold = True
    skills.add_run('English (Full Professional Proficiency), Hindi.')

    doc.save('Pawan_Tiwari_Resume.docx')

if __name__ == '__main__':
    create_resume()
