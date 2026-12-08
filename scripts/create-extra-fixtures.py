"""Opcional: pip install pypdf==6.21.4; fixtures originais derivadas da demo."""
from pypdf import PdfReader, PdfWriter
reader = PdfReader('public/fixtures/pedalpdf-demo.pdf')
writer = PdfWriter()
writer.add_page(reader.pages[0])
with open('public/fixtures/single-page.pdf', 'wb') as output:
    writer.write(output)
writer.encrypt('palco', algorithm='RC4-128')  # Apenas fixture de teste, não recomendação de criptografia.
with open('public/fixtures/protected.pdf', 'wb') as output:
    writer.write(output)
