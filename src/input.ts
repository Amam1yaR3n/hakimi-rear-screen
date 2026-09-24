export class Input {
    keys = new Set<string>();
    vector = { x: 0, y: 0 };
    joystick: { id: number; x: number; y: number; dx: number; dy: number; radius: number } | undefined;
    constructor() {
        window.addEventListener('keydown', e => {
            if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
            this.keys.add(e.key.toLowerCase());
        });
        window.addEventListener('keyup', e => this.keys.delete(e.key.toLowerCase()));
        window.addEventListener('blur', () => this.reset());
    }
    reset(preserveKeys = false) {
        // Upgrade menus clear pointer motion while keydown/keyup keep tracking held keys.
        if (!preserveKeys) this.keys.clear();
        this.joystick = undefined;
        this.vector = { x: 0, y: 0 };
    }
    begin(id: number, x: number, y: number, radius: number) {
        if (this.joystick) return;
        this.joystick = { id, x, y, dx: 0, dy: 0, radius };
    }
    move(id: number, x: number, y: number) {
        const stick = this.joystick;
        if (!stick || stick.id !== id) return;
        const dx = x - stick.x, dy = y - stick.y, length = Math.hypot(dx, dy);
        const scale = length > stick.radius ? stick.radius / length : 1;
        stick.dx = dx * scale; stick.dy = dy * scale;
    }
    end(id: number) { if (this.joystick?.id === id) this.reset(); }
    read(dt: number) {
        const stick = this.joystick;
        let x = stick ? stick.dx / stick.radius : 0, y = stick ? stick.dy / stick.radius : 0;
        if (Math.hypot(x, y) < .08) x = y = 0;
        if (this.keys.size) {
            x = Number(this.keys.has('d') || this.keys.has('arrowright')) - Number(this.keys.has('a') || this.keys.has('arrowleft'));
            y = Number(this.keys.has('s') || this.keys.has('arrowdown')) - Number(this.keys.has('w') || this.keys.has('arrowup'));
        }
        const length = Math.hypot(x, y);
        if (length > 1) { x /= length; y /= length; }
        const k = 1 - Math.exp(-dt * 14);
        this.vector.x += (x - this.vector.x) * k;
        this.vector.y += (y - this.vector.y) * k;
        return this.vector;
    }
}
