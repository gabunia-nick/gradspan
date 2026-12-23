export type GradientStopColor = {
  color: `#${string}`;
  midpoint?: number;
  size: [string, string];
};

export enum GradientType {
  LINEAR = 'linear',
  RADIAL = 'radial',
}

export enum RadialGradientShape {
  CIRCLE = 'circle',
  ELLIPSE = 'ellipse',
}

export type ColorSpace = 'default' | 'srgb' | 'srgb-linear' | 'oklab' | 'oklch' | 'hsl' | 'lab' | 'lch';
export type HueMethod = 'shorter' | 'longer' | 'increasing' | 'decreasing';
export type GradientAppearance = { repeating?: boolean; colorSpace?: ColorSpace; hueMethod?: HueMethod };

export type LinearGradient = GradientAppearance & {
  type: GradientType.LINEAR;
  angle: string;
  stopColors: (GradientStopColor & { id: number })[];
};

export type RadialGradient = GradientAppearance & {
  radius?: string;
  radiusX?: string;
  radiusY?: string;
  type: GradientType.RADIAL;
  shape: RadialGradientShape;
  size: string;
  position?: string;
  stopColors: (GradientStopColor & { id: number })[];
};

export type Gradient = LinearGradient | RadialGradient;
export type GradientLayer = Gradient & { id: number; name: string; visible: boolean };
export type GradientChanges = Partial<GradientAppearance & {
  radius: string;
  radiusX: string;
  radiusY: string;
  name: string;
  visible: boolean;
  angle: string;
  shape: RadialGradientShape;
  size: string;
  position: string;
}>;
