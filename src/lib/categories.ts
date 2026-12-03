// Categorias fixas do app (decisão de 3/12), na ordem de um mercado típico, cada uma
// com sugestões dos itens mais comuns (Figma: V2 · 19 · Montagem).

export type CategoryKey =
  | 'hortifruti'
  | 'carnes'
  | 'laticinios'
  | 'padaria'
  | 'mercearia'
  | 'bebidas'
  | 'limpeza'
  | 'higiene'
  | 'outros';

export type Category = {
  key: CategoryKey;
  label: string;
  suggestions: string[];
  /** Outras palavras que indicam a categoria ao digitar o nome do item. */
  keywords?: string[];
};

export const CATEGORIES: Category[] = [
  {
    key: 'hortifruti',
    label: 'Hortifrúti',
    suggestions: ['Banana', 'Maçã', 'Tomate', 'Cebola', 'Alho', 'Batata', 'Cenoura', 'Alface', 'Limão', 'Laranja'],
    keywords: ['abacate', 'abobora', 'abobrinha', 'beterraba', 'brocolis', 'cheiro-verde', 'chuchu', 'couve', 'mamao', 'manga', 'melancia', 'melao', 'morango', 'pepino', 'pimentao', 'uva', 'mandioca', 'repolho', 'fruta', 'verdura', 'legume'],
  },
  {
    key: 'carnes',
    label: 'Carnes e ovos',
    suggestions: ['Peito de frango', 'Carne moída', 'Alcatra', 'Linguiça', 'Coxa de frango', 'Ovos', 'Bacon', 'Peixe', 'Costela', 'Salsicha'],
    keywords: ['frango', 'carne', 'patinho', 'picanha', 'file', 'acem', 'musculo', 'tilapia', 'salmao', 'sardinha', 'ovo', 'porco', 'lombo', 'hamburguer'],
  },
  {
    key: 'laticinios',
    label: 'Laticínios e frios',
    suggestions: ['Leite', 'Queijo muçarela', 'Presunto', 'Iogurte', 'Manteiga', 'Requeijão', 'Creme de leite', 'Margarina', 'Queijo ralado', 'Peito de peru'],
    keywords: ['queijo', 'mussarela', 'mortadela', 'salame', 'nata', 'coalhada', 'danone'],
  },
  {
    key: 'padaria',
    label: 'Padaria',
    suggestions: ['Pão francês', 'Pão de forma', 'Bolo', 'Torrada', 'Pão de queijo', 'Bisnaguinha', 'Rosca'],
    keywords: ['pao', 'broa', 'croissant', 'sonho'],
  },
  {
    key: 'mercearia',
    label: 'Mercearia',
    suggestions: ['Arroz', 'Feijão', 'Macarrão', 'Açúcar', 'Café', 'Óleo', 'Farinha de trigo', 'Molho de tomate', 'Sal', 'Azeite', 'Aveia', 'Biscoito'],
    keywords: ['farinha', 'fuba', 'milho', 'ervilha', 'atum', 'extrato', 'tempero', 'vinagre', 'maionese', 'ketchup', 'mostarda', 'chocolate', 'achocolatado', 'leite condensado', 'granola', 'cereal', 'bolacha', 'gelatina', 'fermento', 'lentilha', 'grao-de-bico', 'cuscuz', 'tapioca', 'mel', 'geleia'],
  },
  {
    key: 'bebidas',
    label: 'Bebidas',
    suggestions: ['Água mineral', 'Refrigerante', 'Suco', 'Cerveja', 'Água com gás', 'Chá', 'Vinho', 'Energético'],
    keywords: ['agua', 'refri', 'coca', 'guarana', 'isotonico', 'vodka', 'cachaca'],
  },
  {
    key: 'limpeza',
    label: 'Limpeza',
    suggestions: ['Detergente', 'Sabão em pó', 'Amaciante', 'Água sanitária', 'Desinfetante', 'Esponja', 'Saco de lixo', 'Papel toalha', 'Multiuso'],
    keywords: ['sabao', 'lava-roupas', 'alvejante', 'limpador', 'vassoura', 'rodo', 'pano', 'lustra-moveis', 'cloro'],
  },
  {
    key: 'higiene',
    label: 'Higiene',
    suggestions: ['Papel higiênico', 'Pasta de dente', 'Sabonete', 'Xampu', 'Condicionador', 'Desodorante', 'Escova de dente', 'Fio dental', 'Absorvente'],
    keywords: ['shampoo', 'creme dental', 'fralda', 'cotonete', 'algodao', 'barbeador', 'lenco'],
  },
  {
    key: 'outros',
    label: 'Outros',
    suggestions: ['Pilhas', 'Fósforo', 'Vela', 'Ração', 'Carvão', 'Guardanapo'],
  },
];

const BY_KEY = Object.fromEntries(CATEGORIES.map((c) => [c.key, c])) as Record<CategoryKey, Category>;

/** Categoria de um item (sem categoria ou desconhecida = Outros). */
export function categoryOf(key: string | null | undefined): Category {
  return (key && BY_KEY[key as CategoryKey]) || BY_KEY.outros;
}

/** Para comparar nomes: minúsculas, sem acento e sem espaços sobrando. */
export const normalize = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();

const TERMS: { term: string; key: CategoryKey }[] = CATEGORIES.flatMap((c) =>
  [...c.suggestions, ...(c.keywords ?? [])].map((t) => ({ term: normalize(t), key: c.key })),
).sort((a, b) => b.term.length - a.term.length);

/** Palpite de categoria pelo nome digitado ("Arroz 5 kg" → Mercearia). null = sem palpite. */
export function guessCategory(name: string): CategoryKey | null {
  const n = ` ${normalize(name)} `;
  if (n.trim().length < 3) return null;
  // Palavra inteira ou começo de palavra ("ovos" acha "ovo", "frango" acha "peito de frango").
  for (const { term, key } of TERMS) {
    if (n.includes(` ${term} `) || n.includes(` ${term}`)) return key;
  }
  return null;
}
