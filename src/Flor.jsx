// O lírio bordado: cada aula dada preenche uma parte da flor.
// Light tem 4 partes, Standard 8 e Fluency 12 (pétalas, pétalas diagonais e pontas).

const giros = [([x, y]) => [x, y], ([x, y]) => [-y, x], ([x, y]) => [-x, -y], ([x, y]) => [y, -x]];
const girar = (pontos) => giros.map((giro) => pontos.map(giro));

const PETALA = [[0, -2], [-1, -3], [0, -3], [1, -3], [-1, -4], [0, -4], [1, -4], [-1, -5], [0, -5], [1, -5], [0, -6]];
const DIAGONAL = [[2, -2], [3, -3], [4, -3], [3, -4], [4, -4], [5, -4], [4, -5], [5, -5]];
const PONTA = [[0, -8], [-2, -7], [2, -7]];
const PARTES = [
  ...girar(PETALA).map((pontos) => ["a", pontos]),
  ...girar(DIAGONAL).map((pontos) => ["b", pontos]),
  ...girar(PONTA).map((pontos) => ["c", pontos]),
];
const MIOLO = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]];

const Pontos = ({ lista }) =>
  lista.map(([x, y]) => <rect key={`${x},${y}`} x={x - 0.44} y={y - 0.44} width={0.88} height={0.88} />);

export default function Flor({ dadas = 0, previstas = 4 }) {
  return (
    <svg className="flor" viewBox="-8.5 -8.5 17 17" aria-hidden="true">
      {PARTES.slice(0, previstas).map(([tipo, pontos], i) => (
        <g key={i} className={i < dadas ? `cheia ${tipo}` : undefined}><Pontos lista={pontos} /></g>
      ))}
      <g className={dadas > 0 ? "miolo" : undefined}><Pontos lista={MIOLO} /></g>
    </svg>
  );
}
