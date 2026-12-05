# Petit Belo · catálogo

Site catálogo de roupas e laços infantis. Os produtos vêm de uma **planilha** e as fotos de **pastas do Google Drive**; nada de imagem fica no repositório. A compra é feita pelo WhatsApp (71) 98636-2655.

## Como cadastrar produtos

Tudo fica na pasta **roupas** do Drive (compartilhada como "qualquer pessoa com o link"):

```
roupas/
  Catálogo                    ← planilha: uma linha por produto
  Blusas & Camisetas/         ← categoria: o site mostra o nome da pasta como está
    CAM-001 Camisa Bebê/      ← produto: o nome da pasta começa com o código da planilha
      01.jpg
      02.jpg                  ← fotos em ordem; a primeira é a capa
  Laços & Tiaras/
    LAC-001 Laço rosa/
  _ARQUIVO/                   ← pastas que começam com "_" não aparecem no site
```

### A planilha "Catálogo"

| Coluna | |
|---|---|
| Código | Obrigatório e único. A pasta de fotos começa com ele (`CAM-001 ...`). Vai na mensagem do WhatsApp e no link do produto (`/#/p/cam-001`). |
| Título | Se ficar vazio, usa o nome da pasta sem o código. |
| Preço | Vazio aparece como "Consulte". Aceita `29,90`, `R$ 29,90`, `29.90`. |
| Preço promocional | Se for menor que o preço, o preço normal aparece riscado. |
| Descrição, Tamanhos, Cores, Tecido | Opcionais. Tamanhos e cores separados por vírgula. |
| Categoria | Usada quando o produto ainda não tem pasta no Drive. Se tem pasta, vale a pasta de categoria. Vazio: "Outros". |
| Destaque | Aparece primeiro e pode virar a foto de capa do site. |
| Esgotado | Continua no site com o selo "Esgotado". |

A ordem dos produtos no site segue a ordem das linhas (destaques primeiro). A aba "Como preencher" da planilha repete estas regras.

### Categorias

Cada pasta dentro da pasta principal é uma categoria, e o site usa o nome exatamente como está no Drive. Pasta vazia aparece como "em breve". Produto que ainda não tem pasta usa a coluna "Categoria" da planilha.

### Produto sem pasta / com problema

Um produto com problema nunca derruba os outros. Linha da planilha sem pasta no Drive aparece no site com "Foto em breve" (e um aviso no /conferir); assim que a pasta com o código for criada, as fotos entram sozinhas. Só não aparece o que estiver numa pasta arquivada (`_ARQUIVO`). O ícone mostrado quando a categoria não tem foto é escolhido por palavra-chave no nome (laço, vestido, pijama…), só para enfeitar.

### Tirar um produto do ar

Mova a pasta dele para `_ARQUIVO` (ou qualquer pasta que comece com `_`) ou apague a linha da planilha.

### Conferir erros de cadastro

Abra **/conferir** no site (ex.: `https://petit-belo.vercel.app/conferir`). A página lê o Drive na hora e lista linhas sem pasta, pastas com fotos sem código, preços inválidos, produtos sem foto etc. `?formato=json` devolve o mesmo em JSON.

O site atualiza sozinho em até ~1 minuto (cache da API). Não precisa publicar de novo. Se todas as pastas de produto vierem sem fotos (por exemplo, logo depois de mexer no compartilhamento), essa leitura fica só 15 segundos em cache.

### Formato antigo

Uma pasta de produto com um doc **Dados** (`Titulo - ...`, `Preço - ...`, `Descrição - ...`) e fotos numa subpasta continua funcionando, mas aparece como aviso no /conferir. Para migrar: ponha o produto na planilha com um código e renomeie a pasta começando pelo código. A partir daí o doc é ignorado e pode ser apagado.

## Técnica

- `index.html`, `styles.css`, `app.js`: front estático, responsivo, sem build.
- `lib/catalogo.js`: percorre a pasta pública do Drive (`embeddedfolderview`), lê a planilha (export CSV) e junta os dois. Também gera a lista de problemas.
- `lib/drive.js`: leitura do Drive (com no máximo 8 leituras simultâneas). `lib/parse.js`: funções puras (CSV, preços, códigos).
- `api/catalogo.js`: JSON do site, cache de 1 min na CDN (15 s quando a leitura parece incompleta). `api/conferir.js`: página /conferir, sem cache.
- As imagens carregam no navegador direto de `lh3.googleusercontent.com/d/<id>` (com fallback para `drive.google.com/thumbnail`).
- Variáveis de ambiente opcionais na Vercel: `DRIVE_ROOT_ID` (outra pasta raiz) e `CATALOGO_SHEET_ID` (outra planilha; sem ela, usa a planilha "Catálogo" da pasta raiz).
- Testes: `npm test` (Node 22+, sem dependências).
