/** Cena base: a interface é reconstruída a cada mudança de tamanho ou de estado. */
import Phaser from 'phaser';
import { addButton } from '../ui/button';
import { Rect, uiScale } from '../ui/layout';
import { pixelRatio } from '../ui/text';

export interface View {
  w: number;
  h: number;
}

export abstract class BaseScene extends Phaser.Scene {
  private dirty = false;

  create(): void {
    const onResize = (): void => this.refresh();
    this.scale.on(Phaser.Scale.Events.RESIZE, onResize);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.scale.off(Phaser.Scale.Events.RESIZE, onResize));
    this.render();
  }

  /** Pede a reconstrução no próximo quadro (seguro dentro de eventos de toque). */
  refresh(): void {
    this.dirty = true;
  }

  override update(_time: number, _delta: number): void {
    if (this.dirty) this.render();
  }

  private render(): void {
    this.dirty = false;
    this.tweens.killAll();
    // `children.removeAll()` só tira os objetos da lista: texturas e áreas de toque
    // continuariam vivas e se acumulariam a cada reconstrução.
    for (const child of [...this.children.list]) child.destroy();
    const ratio = pixelRatio();
    const cssW = this.scale.width / ratio;
    const cssH = this.scale.height / ratio;
    const scale = uiScale(cssW, cssH);
    this.cameras.main.setOrigin(0, 0).setZoom(ratio * scale);
    this.build({ w: cssW / scale, h: cssH / scale });
  }

  protected abstract build(view: View): void;

  protected backButton(rect: Rect, onClick?: () => void): void {
    addButton(this, rect, { icon: 'back', onClick: onClick ?? (() => this.scene.start('menu')) });
  }
}
