export interface MovementAxes {
  /** Strafe: negative = left (A), positive = right (D). */
  strafe: number;
  /** Forward: negative = back (S), positive = forward (W). */
  forward: number;
}

/**
 * Tracks WASD key state. Uses window listeners so keys work without focusing the canvas.
 */
export class KeyboardMovementInput {
  private readonly held = {
    forward: false,
    backward: false,
    left: false,
    right: false,
  };

  private bound = false;

  private readonly onKeyDown = (event: KeyboardEvent): void => {
    this.setKey(event.code, true);
  };

  private readonly onKeyUp = (event: KeyboardEvent): void => {
    this.setKey(event.code, false);
  };

  attach(): void {
    if (this.bound) {
      return;
    }
    window.addEventListener('blur', this.clearHeld);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    this.bound = true;
  }

  detach(): void {
    if (!this.bound) {
      return;
    }
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.clearHeld);
    this.bound = false;
    this.clearHeld();
  }

  private readonly clearHeld = () => {
    this.held.forward = false;
    this.held.backward = false;
    this.held.left = false;
    this.held.right = false;
  };

  /**
   * Raw input axes before camera alignment. Values are -1, 0, or 1 per axis;
   * diagonals are normalized to length 1 so movement speed stays consistent.
   */
  getMovementAxes(): MovementAxes {
    const forward =
      (this.held.forward ? 1 : 0) + (this.held.backward ? -1 : 0);
    const strafe = (this.held.right ? 1 : 0) + (this.held.left ? -1 : 0);

    const length = Math.hypot(strafe, forward);
    if (length === 0) {
      return { strafe: 0, forward: 0 };
    }

    return {
      strafe: strafe / length,
      forward: forward / length,
    };
  }

  private setKey(code: string, pressed: boolean): void {
    switch (code) {
      case 'KeyW':
        this.held.forward = pressed;
        break;
      case 'KeyS':
        this.held.backward = pressed;
        break;
      case 'KeyA':
        this.held.left = pressed;
        break;
      case 'KeyD':
        this.held.right = pressed;
        break;
      default:
        break;
    }
  }
}