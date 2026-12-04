# Petit Belo · catálogo

Site catálogo de roupas e laços infantis. Os produtos e as fotos vêm **direto de uma pasta do Google Drive**; nada de imagem fica no repositório. A compra é feita pelo WhatsApp (71) 98636-2655.

## Como cadastrar produtos (no Drive)

A pasta raiz é **roupas** (compartilhada como "qualquer pessoa com o link"):

```
roupas/
  CAMISAS/            ← pasta de categoria
    CAMISA 1/         ← pasta do produto
      Dados           ← Google Doc com os dados
      FOTOS/          ← fotos do produto (a 1ª em ordem alfabética é a capa)
  LAÇOS/
    LACO ROSA/
      Dados
      FOTOS/
```

Conteúdo do doc **Dados** (uma informação por linha, `Campo - valor` ou `Campo: valor`):

```
Titulo - Camisa Bebe
Preço - 29.90
Descrição - bom e bonito
Tamanhos - P, M, G            (opcional)
Cores - Rosa, Off-white       (opcional)
Tecido - 100% algodão         (opcional)
Categoria - Vestidos          (opcional; se não tiver, usa o nome da pasta)
Preço promocional - 24.90     (opcional; mostra o preço antigo riscado)
Destaque - sim                (opcional; aparece primeiro e na capa do site)
Esgotado - sim                (opcional)
```

O site atualiza sozinho em até ~5 minutos (cache da API). Não precisa publicar de novo.

### Categorias

Laços & Tiaras · Vestidos · Conjuntos · Blusas & Camisetas · Shorts, Saias & Calças · Bebê · Pijamas · Moda Praia · Acessórios.
O nome da pasta é reconhecido por palavra-chave (`CAMISAS` → Blusas & Camisetas, `LAÇOS` → Laços & Tiaras, `BODY` → Bebê…). Uma pasta com nome que não bate com nenhuma vira uma categoria nova.

## Técnica

- `index.html`, `styles.css`, `app.js`: front estático, responsivo, sem build.
- `api/catalogo.js`: função serverless da Vercel que percorre a pasta pública do Drive (`embeddedfolderview`), lê o doc `Dados` (export em texto) e devolve JSON. Cache de 5 min na CDN.
- As imagens carregam no navegador direto de `lh3.googleusercontent.com/d/<id>` (com fallback para `drive.google.com/thumbnail`).
- Para trocar a pasta raiz, defina a variável de ambiente `DRIVE_ROOT_ID` na Vercel.
