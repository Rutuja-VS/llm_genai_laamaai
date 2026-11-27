import zipfile, io, xml.etree.ElementTree as ET

with zipfile.ZipFile('visual_results.zip', 'r') as z:
    for name in z.namelist():
        if name.endswith('.docx'):
            print('=== DOCX:', name)
            doc_bytes = z.read(name)
            with zipfile.ZipFile(io.BytesIO(doc_bytes), 'r') as docx_zip:
                tree = ET.fromstring(docx_zip.read('word/document.xml'))
                ns = {
                    'w': 'http://schemas.openxmlformats.org/wordprocessingml/2006/main',
                    'a': 'http://schemas.openxmlformats.org/drawingml/2006/main'
                }
                rel_tree = ET.fromstring(docx_zip.read('word/_rels/document.xml.rels'))
                rel_ns = {'r': 'http://schemas.openxmlformats.org/package/2006/relationships'}
                id_to_target = {rel.attrib['Id']: rel.attrib['Target'] for rel in rel_tree.findall('.//r:Relationship', rel_ns)}
                
                for p in tree.findall('.//w:p', ns):
                    p_text = ''.join([t.text for t in p.findall('.//w:t', ns) if t.text]).strip()
                    blips = p.findall('.//a:blip', ns)
                    if blips or p_text:
                        img_targets = [id_to_target.get(b.attrib.get('{http://schemas.openxmlformats.org/officeDocument/2006/relationships}embed'), '') for b in blips]
                        if img_targets or p_text:
                            print(f'Text: "{p_text}" | Images: {img_targets}')
