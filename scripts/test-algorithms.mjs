import assert from 'node:assert/strict';
import { createNode } from '../src/algorithms/node.js';
import { computeSequentialRoute } from '../src/algorithms/sequentialRouter.js';
import { computeGreedyRoute } from '../src/algorithms/greedyRouter.js';
import {
  buildHaversineMatrix,
  formatDuration,
  formatKm,
  haversineDistance,
} from '../src/utils/distance.js';
import { buildPathIndex, pointAtDistance } from '../src/utils/animation.js';

function runTest(name, fn) {
  fn();
  console.log(`PASS: ${name}`);
}

// 1. Uji rumus Haversine ITS -> Tunjungan Plaza (~6.0 - 6.6 km)
runTest('Haversine ITS -> Tunjungan Plaza berada pada rentang 6.0 - 6.6 km', () => {
  const its = createNode({
    id: 'start',
    type: 'start',
    name: 'Kampus ITS',
    lat: -7.282356,
    lng: 112.794925,
  });
  const tp = createNode({
    id: 'tp',
    type: 'destination',
    name: 'Tunjungan Plaza',
    lat: -7.2626,
    lng: 112.7395,
  });

  const distMeters = haversineDistance(its, tp);
  assert.ok(
    distMeters >= 6000 && distMeters <= 6600,
    `Expected distance between 6000m and 6600m, got ${distMeters}m`
  );
  assert.equal(haversineDistance(its, its), 0);
});

// 2. Uji properti simetris dan diagonal nol pada Distance Matrix
runTest('Distance Matrix Haversine bersifat simetris dengan diagonal nol', () => {
  const nodes = [
    createNode({ type: 'start', name: 'S', lat: -7.282356, lng: 112.794925 }),
    createNode({ type: 'destination', name: 'A', lat: -7.275, lng: 112.78 }),
    createNode({ type: 'destination', name: 'B', lat: -7.29, lng: 112.8 }),
    createNode({ type: 'destination', name: 'C', lat: -7.265, lng: 112.745 }),
  ];

  const matrix = buildHaversineMatrix(nodes);
  assert.equal(matrix.length, 4);

  for (let i = 0; i < 4; i += 1) {
    assert.equal(matrix[i].length, 4);
    assert.equal(matrix[i][i], 0, `Diagonal [${i}][${i}] harus 0`);
    for (let j = 0; j < 4; j += 1) {
      assert.equal(
        matrix[i][j],
        matrix[j][i],
        `Matriks harus simetris pada [${i}][${j}]`
      );
      if (i !== j) {
        assert.ok(matrix[i][j] > 0);
      }
    }
  }
});

// 3. Uji mode Sequential selalu mengikuti [0..N-1]
runTest('Sequential Router menghasilkan urutan [0..N-1]', () => {
  const nodes = [
    createNode({ type: 'start', name: 'Start', lat: -7.28, lng: 112.79 }),
    createNode({ type: 'destination', name: 'D1', lat: -7.27, lng: 112.78 }),
    createNode({ type: 'destination', name: 'D2', lat: -7.26, lng: 112.77 }),
    createNode({ type: 'destination', name: 'D3', lat: -7.25, lng: 112.76 }),
  ];
  const matrix = buildHaversineMatrix(nodes);
  const seq = computeSequentialRoute(nodes, matrix);

  assert.deepEqual(seq.routeOrder, [0, 1, 2, 3]);
  assert.equal(seq.segments.length, 3);
  assert.equal(seq.segments[0].fromIndex, 0);
  assert.equal(seq.segments[0].toIndex, 1);
  assert.equal(seq.segments[2].fromIndex, 2);
  assert.equal(seq.segments[2].toIndex, 3);
});

// 4. Uji matriks 4-simpul buatan di mana urutan input tidak efisien
runTest('Greedy Nearest Neighbor menemukan urutan lebih pendek pada matriks buatan 4-simpul', () => {
  const nodes = [
    createNode({ id: '0', type: 'start', name: 'Start', lat: 0, lng: 0 }),
    createNode({ id: '1', type: 'destination', name: 'Tujuan 1', lat: 0, lng: 1 }),
    createNode({ id: '2', type: 'destination', name: 'Tujuan 2', lat: 0, lng: 2 }),
    createNode({ id: '3', type: 'destination', name: 'Tujuan 3', lat: 0, lng: 3 }),
  ];

  // Urutan input: 0 -> 1 -> 2 -> 3 total = 5000 + 1500 + 1200 = 7700 m
  // Greedy dari 0:
  //   - Langkah 1: terdekat dari 0 adalah 3 (1000 m) -> visited {0, 3}
  //   - Langkah 2: dari 3, terdekat ke {1, 2} adalah 2 (1200 m) -> visited {0, 3, 2}
  //   - Langkah 3: dari 2 ke 1 (1500 m) -> visited {0, 3, 2, 1}
  //   Total Greedy = 1000 + 1200 + 1500 = 3700 m
  const matrix = [
    [0, 5000, 3000, 1000],
    [5000, 0, 1500, 6000],
    [3000, 1500, 0, 1200],
    [1000, 6000, 1200, 0],
  ];

  const seq = computeSequentialRoute(nodes, matrix);
  const greedy = computeGreedyRoute(nodes, matrix);

  assert.deepEqual(seq.routeOrder, [0, 1, 2, 3]);
  assert.equal(seq.decisionTotal, 7700);

  assert.deepEqual(greedy.routeOrder, [0, 3, 2, 1]);
  assert.equal(greedy.decisionTotal, 3700);
  assert.ok(greedy.decisionTotal < seq.decisionTotal);
  assert.equal(greedy.steps.length, 3);
  assert.equal(greedy.steps[0].chosenIndex, 3);
  assert.equal(greedy.steps[1].chosenIndex, 2);
  assert.equal(greedy.steps[2].chosenIndex, 1);
});

// 5. Uji Greedy mengunjungi setiap simpul tepat 1 kali + tie-breaker indeks terkecil
runTest('Greedy mengunjungi setiap simpul tepat satu kali dan memilih indeks terkecil saat seri', () => {
  const nodes = Array.from({ length: 5 }, (_, i) =>
    createNode({
      id: `n-${i}`,
      type: i === 0 ? 'start' : 'destination',
      name: `Node ${i}`,
      lat: -7.28 + i * 0.005,
      lng: 112.79 + i * 0.005,
    })
  );

  // Jarak dari 0 ke 1, 2, 3, 4 dibuat sama-sama 1000 m untuk menguji tie-breaker
  const tieMatrix = [
    [0, 1000, 1000, 1000, 1000],
    [1000, 0, 500, 900, 1200],
    [1000, 500, 0, 400, 800],
    [1000, 900, 400, 0, 300],
    [1000, 1200, 800, 300, 0],
  ];

  const greedy = computeGreedyRoute(nodes, tieMatrix);
  assert.equal(greedy.routeOrder.length, nodes.length);
  assert.equal(new Set(greedy.routeOrder).size, nodes.length);
  assert.deepEqual(greedy.routeOrder, [0, 1, 2, 3, 4]);
});

// 6. Uji dengan 1 titik tujuan: hasil Sequential dan Greedy identik
runTest('Dengan 1 titik tujuan, Sequential dan Greedy menghasilkan rute identik', () => {
  const nodes = [
    createNode({ type: 'start', name: 'Start', lat: -7.282356, lng: 112.794925 }),
    createNode({ type: 'destination', name: 'Dest 1', lat: -7.275, lng: 112.78 }),
  ];
  const matrix = buildHaversineMatrix(nodes);
  const seq = computeSequentialRoute(nodes, matrix);
  const greedy = computeGreedyRoute(nodes, matrix);

  assert.deepEqual(seq.routeOrder, [0, 1]);
  assert.deepEqual(greedy.routeOrder, [0, 1]);
  assert.equal(seq.decisionTotal, greedy.decisionTotal);
});

// 7. Uji utilitas format dan interpolasi animasi kendaraan
runTest('Utilitas formatKm, formatDuration, dan interpolasi jalur bekerja akurat', () => {
  assert.equal(formatKm(2456), '2.46');
  assert.equal(formatDuration(125, 'id'), '2 mnt');
  assert.equal(formatDuration(3720, 'en'), '1 h 2 min');
  assert.equal(formatDuration(null, 'id'), '-');

  const path = buildPathIndex([
    [112.79, -7.28],
    [112.80, -7.28],
  ]);
  assert.ok(path.totalLength > 1000 && path.totalLength < 1200);

  const mid = pointAtDistance(path, path.totalLength / 2);
  assert.ok(Math.abs(mid.lng - 112.795) < 1e-6);
  assert.ok(Math.abs(mid.lat - -7.28) < 1e-6);
  assert.ok(Math.abs(mid.bearing - 90) < 1);
});

console.log('\nALL ALGORITHM & UTILITY TESTS PASSED');
