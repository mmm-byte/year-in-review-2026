export class AvatarRig {
  constructor(avatarEl, companionEl) {
    this.avatarEl = avatarEl;
    this.companionEl = companionEl;
    this.walkTimeout = null;
    this.xOffset = 0;
  }

  setSceneState(stateName) {
    if (!this.avatarEl) return;
    this.avatarEl.classList.remove(
      'avatar-fireworks',
      'avatar-smu-focus',
      'avatar-smu-stress',
      'avatar-graduation',
      'avatar-recovery',
      'avatar-climb',
      'avatar-renewal'
    );
    this.avatarEl.classList.add(`avatar-${stateName}`);
    if (this.companionEl) {
      this.companionEl.classList.toggle('visible', stateName === 'renewal');
    }
  }

  onPointerMove(normX) {
    if (!this.avatarEl) return;
    // Map cursor (-0.5 to 0.5) to subtle spatial walk offset
    const targetShift = Math.max(-75, Math.min(45, (normX - 0.5) * 120));
    const facing = normX < 0.45 ? -1 : 1;
    this.xOffset = targetShift;
    this.avatarEl.classList.add('walking');
    this.avatarEl.style.transform = `translateX(${targetShift.toFixed(1)}px) scaleX(${facing})`;

    clearTimeout(this.walkTimeout);
    this.walkTimeout = window.setTimeout(() => {
      this.avatarEl.classList.remove('walking');
      this.avatarEl.style.transform = `translateX(${targetShift.toFixed(1)}px) scaleX(1)`;
    }, 260);
  }
}
