/** Phone vibrations. iPhones do not allow them on the web: nothing happens there. */
class Haptics {
  private enabled = true;

  public isSupported(): boolean {
    return typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function';
  }

  public setEnabled(enabled: boolean) {
    this.enabled = enabled;
  }

  public nearMiss() {
    this.vibrate(18);
  }

  public shieldBreak() {
    this.vibrate([35, 30, 35]);
  }

  public crash() {
    this.vibrate(90);
  }

  private vibrate(pattern: number | number[]) {
    if (this.enabled && this.isSupported()) navigator.vibrate(pattern);
  }
}

export const haptics = new Haptics();
