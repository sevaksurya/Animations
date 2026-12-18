import { Frame, Landscape } from './landscape';

const vertexSource = `
  attribute vec2 position;
  varying vec2 screen;
  void main() {
    screen = vec2(position.x + 1.0, 1.0 - position.y) * 0.5;
    gl_Position = vec4(position, 0.0, 1.0);
  }`;

const fragmentSource = `
  precision highp float;
  uniform sampler2D painting;
  uniform sampler2D movement;
  uniform vec4 frame;
  uniform float horizon;
  uniform float seconds;
  varying vec2 screen;
  void main() {
    vec2 uv = (screen - frame.xy) / frame.zw;
    vec2 weights = texture2D(movement, uv).rg;
    float wind = sin(seconds * 0.70 + uv.y * 5.2 + uv.x * 5.8)
               + 0.39 * sin(seconds * 1.19 - uv.y * 6.0 + uv.x * 13.5);
    vec2 sampleAt = uv + weights.r * vec2(wind * 0.0026,
      sin(seconds * 0.93 + uv.x * 8.2 + uv.y * 4.0) * 0.00057);

    // Logarithmic spacing makes each wave spread out as it travels downstream.
    float depth = clamp((uv.y - horizon) / (1.0 - horizon), 0.0, 1.0);
    float flow = log(depth + 0.066) * 31.0 - seconds * 1.77;
    float bend = sin(uv.x * 13.0 + depth * 4.0);
    float ripple = sin(flow + bend * 2.6 + uv.x * 9.0);
    float wavelet = sin(flow * 1.87 + uv.x * 38.0 - 1.4 * bend - seconds * 0.20);
    float water = weights.g * smoothstep(0.0, 0.13, depth);
    sampleAt += water * vec2(
      (ripple * 0.0012 + wavelet * 0.0005) * (0.3 + depth),
      (ripple * 0.0026 + wavelet * 0.0009) * (0.25 + depth)
    );
    vec3 ink = texture2D(painting, sampleAt).rgb;
    float glimmer = smoothstep(0.38, 0.9, ink.r) * water;
    ink += vec3(0.025, 0.018, 0.006) * (ripple + 0.45 * wavelet) * glimmer;
    gl_FragColor = vec4(ink, 1.0);
  }`;

function motionMap(art: Landscape): HTMLCanvasElement {
  const map = document.createElement('canvas');
  const scale = Math.min(1, 900 / Math.max(art.width, art.height));
  map.width = Math.round(art.width * scale);
  map.height = Math.round(art.height * scale);
  const ctx = map.getContext('2d')!;
  ctx.scale(map.width / art.width, map.height / art.height);
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, art.width, art.height);
  for (const tree of art.trees) {
    const weight = ctx.createLinearGradient(0, 0, 0, tree.root);
    weight.addColorStop(0, '#ff0000');
    weight.addColorStop(0.56, '#a60000');
    weight.addColorStop(1, '#000');
    ctx.fillStyle = weight;
    ctx.fill(new Path2D(tree.outline));
  }
  ctx.fillStyle = '#00ff00';
  ctx.fill(new Path2D(art.water));
  ctx.fillStyle = ctx.strokeStyle = '#000';
  ctx.lineWidth = 4;
  for (const outline of art.stones) {
    const rock = new Path2D(outline);
    ctx.fill(rock);
    ctx.stroke(rock);
  }
  return map;
}

/** One textured quad moves the ink within the canopy and river masks. */
export class WindAndWater {
  private readonly program: WebGLProgram;
  private readonly buffer: WebGLBuffer;
  private readonly textures: WebGLTexture[] = [];
  private readonly frameLocation: WebGLUniformLocation | null;
  private readonly timeLocation: WebGLUniformLocation | null;
  private readonly horizonLocation: WebGLUniformLocation | null;

  static create(canvas: HTMLCanvasElement): WindAndWater | undefined {
    const gl = canvas.getContext('webgl', {
      alpha: false,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: 'low-power',
    });
    if (!gl || gl.isContextLost()) return undefined;
    try {
      return new WindAndWater(gl);
    } catch {
      return undefined;
    }
  }

  private constructor(private readonly gl: WebGLRenderingContext) {
    const program = gl.createProgram()!;
    for (const [type, source] of [
      [gl.VERTEX_SHADER, vertexSource],
      [gl.FRAGMENT_SHADER, fragmentSource],
    ] as const) {
      const shader = gl.createShader(type)!;
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      gl.deleteProgram(program);
      throw new Error('The landscape shader could not be linked.');
    }
    this.program = program;
    gl.useProgram(program);
    this.buffer = gl.createBuffer()!;
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const position = gl.getAttribLocation(program, 'position');
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
    this.frameLocation = gl.getUniformLocation(program, 'frame');
    this.timeLocation = gl.getUniformLocation(program, 'seconds');
    this.horizonLocation = gl.getUniformLocation(program, 'horizon');
    ['painting', 'movement'].forEach((name, i) => {
      const texture = gl.createTexture()!;
      this.textures.push(texture);
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.uniform1i(gl.getUniformLocation(program, name), i);
    });
  }

  setPainting(image: HTMLImageElement, art: Landscape): void {
    const gl = this.gl;
    [image, motionMap(art)].forEach((source, index) => {
      gl.activeTexture(gl.TEXTURE0 + index);
      gl.bindTexture(gl.TEXTURE_2D, this.textures[index]);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    });
    gl.uniform1f(this.horizonLocation, art.horizon / art.height);
  }

  draw(frame: Frame, width: number, height: number, time: number): void {
    const gl = this.gl;
    gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
    gl.uniform4f(
      this.frameLocation,
      frame.x / width,
      frame.y / height,
      frame.width / width,
      frame.height / height,
    );
    gl.uniform1f(this.timeLocation, time);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  destroy(): void {
    for (const texture of this.textures) this.gl.deleteTexture(texture);
    this.gl.deleteBuffer(this.buffer);
    this.gl.deleteProgram(this.program);
  }
}

/** Canvas 2D keeps both wind and current animated on devices without WebGL. */
export class PaintedCurrent {
  readonly water: Path2D;
  private readonly canopies: { path: Path2D; root: number }[];

  constructor(private readonly art: Landscape) {
    this.water = new Path2D(art.water);
    for (const stone of art.stones) this.water.addPath(new Path2D(stone));
    this.canopies = art.trees.map((tree) => ({ path: new Path2D(tree.outline), root: tree.root }));
  }

  draw(ctx: CanvasRenderingContext2D, image: HTMLImageElement, time: number): void {
    const { width, height, horizon } = this.art;
    this.canopies.forEach(({ path, root }, index) => {
      ctx.save();
      ctx.clip(path);
      const band = Math.ceil(root / 22);
      for (let y = 0; y < root; y += band) {
        const sway = (1 - y / root) * Math.sin(time * 0.7 + (y / root) * 3 + index * 2.1);
        ctx.drawImage(image, 0, y, width, band + 1, sway * width * 0.0026, y, width, band + 1);
      }
      ctx.restore();
    });
    ctx.save();
    ctx.clip(this.water, 'evenodd');
    const band = Math.max(3, Math.ceil((height - horizon) / 72));
    for (let y = horizon; y < height; y += band) {
      const depth = (y - horizon) / (height - horizon);
      const wave = Math.sin(Math.log(depth + 0.066) * 31 - time * 1.77);
      const dy = wave * (depth + 0.13) * height * 0.0029;
      const dx = Math.sin(depth * 23 - time * 1.24) * depth * width * 0.0016;
      ctx.drawImage(image, 0, y + dy, width, band + 1, dx, y, width, band + 1);
    }
    ctx.restore();
  }
}
