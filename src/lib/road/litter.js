import * as THREE from "three";
/* Dry oak leaves lying on the road: "LeafSet030", ambientCG (CC0). One mesh, each leaf slightly curled so it lifts off its own shadow. */
export function litter(scene, load) {
  const t = (f, c) => { const x = new THREE.Texture(), im = new Image(); if (c) x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = 8; im.src = `/road/${f}.webp`; load.push(im.decode().then(() => { x.image = im; x.needsUpdate = true; })); return x; };
  const map = t("leaf_color", true), alphaMap = t("leaf_opacity"), mat = new THREE.MeshStandardMaterial({ map, alphaMap, alphaTest: .45, roughness: .85, side: THREE.DoubleSide }), mesh = new THREE.Mesh(new THREE.BufferGeometry(), mat); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; mesh.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map /* three.js adds it when drawing shadows; without it here a second shader is made on the spot */, alphaMap, alphaTest: .45, side: THREE.DoubleSide }); scene.add(mesh);
  return { mesh, mat,
    /** blocked: rectangles [x0, z0, x1, z1] that must stay readable. */
    scatter(w, h, blocked, count) { let s = 77; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, P = [], Q = [], I = [], K = 5; let made = 0;
      for (let tries = 0; tries < count * 8 && made < count; tries++) { const near = rnd() < .45, x = near ? Math.sin(made * 2.7) * w * .38 + (rnd() - .5) * 1.1 : (rnd() - .5) * w, z = near ? Math.cos(made * 1.3) * h * .42 + (rnd() - .5) * .8 : (rnd() - .5) * h; if (blocked.some(([a, b, c, d]) => x > a && x < c && z > b && z < d)) continue; made++;
        const L = .085 + rnd() * .06, a = rnd() * 6.283, c = Math.cos(a), n = Math.sin(a), curl = .006 + rnd() * .022, tip = rnd() * .02, cu = Math.floor(rnd() * 4), cv = Math.floor(rnd() * 4), base = P.length / 3;
        for (let j = 0; j <= K; j++) for (let i = 0; i <= K; i++) { const u = i / K - .5, v = j / K - .5, y = .004 + curl * 4 * v * v + tip * (u + .5) ** 2; P.push(x + (u * c - v * n) * L, y, z + (u * n + v * c) * L); Q.push((cu + i / K) / 4, (cv + j / K) / 4); }
        for (let j = 0; j < K; j++) for (let i = 0; i < K; i++) { const o = base + j * (K + 1) + i; I.push(o, o + K + 1, o + 1, o + 1, o + K + 1, o + K + 2); } }
      const g = new THREE.BufferGeometry(); g.setIndex(I); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(Q, 2)); g.computeVertexNormals(); mesh.geometry.dispose(); mesh.geometry = g; } };
}
