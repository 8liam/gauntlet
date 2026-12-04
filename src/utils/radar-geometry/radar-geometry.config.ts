/** Axis 0 points straight up. Screen y grows downwards, so increasing angles run clockwise. */
export const START_ANGLE_DEG = -90;
export const FULL_TURN_DEG = 360;
export const DEG_TO_RAD = Math.PI / 180;
/** Coordinates are rounded so cos(90deg) never leaks 1e-14 noise into attributes. */
export const COORD_DECIMALS = 2;
export const DECIMAL_BASE = 10;
/** Points within this many units of the centre line count as centred for label anchoring. */
export const ANCHOR_CENTRE_TOLERANCE = 1;
export const POINT_SEPARATOR = ' ';
export const COORD_SEPARATOR = ',';
export const MIN_VALUE = 0;
