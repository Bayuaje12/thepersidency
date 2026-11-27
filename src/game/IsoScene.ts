import Phaser from 'phaser';
import type { WorldState, BuildingInstance, BuildingTypeId } from '../types/game';
import { TERRAIN_COLORS, type WorldMap, type Tile } from './types';
import { generateWorldMap } from './worldgen';
import { BUILDINGS, canPlaceBuilding } from './buildings';

const TILE_W = 64;
const TILE_H = 32;

export interface IsoSceneData {
  world: WorldState;
  onTileClick?: (x: number, y: number, tile: Tile) => void;
}

export class IsoScene extends Phaser.Scene {
  private world!: WorldState;
  private map!: WorldMap;
  private dragStart?: Phaser.Math.Vector2;
  private camStart?: Phaser.Math.Vector2;
  private hoverGfx!: Phaser.GameObjects.Graphics;
  private buildingGfx!: Phaser.GameObjects.Graphics;
  private infoText!: Phaser.GameObjects.Text;
  private onTileClick?: (x: number, y: number, tile: Tile) => void;
  private selectedBuilding: BuildingTypeId | null = null;
  private pointerMoved = false;

  constructor() { super('IsoScene'); }

  init(data: IsoSceneData) {
    this.world = data.world;
    this.onTileClick = data.onTileClick;
  }

  create() {
    this.map = generateWorldMap(this.world.settings);
    this.cameras.main.setBackgroundColor('#143b63');
    this.renderTerrain();
    this.buildingGfx = this.add.graphics().setDepth(5);
    this.hoverGfx = this.add.graphics().setDepth(10);
    this.infoText = this.add.text(12, 12, '', {
      fontFamily: 'Segoe UI, sans-serif', fontSize: '13px', color: '#f4efe3',
      backgroundColor: 'rgba(16,38,28,0.72)', padding: { x: 8, y: 6 },
    }).setScrollFactor(0).setDepth(20);

    const center = this.tileToWorld(Math.floor(this.map.width / 2), Math.floor(this.map.height / 2));
    this.cameras.main.centerOn(center.x, center.y);
    this.cameras.main.setZoom(this.getDefaultZoom());

    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      this.dragStart = new Phaser.Math.Vector2(p.x, p.y);
      this.camStart = new Phaser.Math.Vector2(this.cameras.main.scrollX, this.cameras.main.scrollY);
      this.pointerMoved = false;
    });
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      if (p.isDown && this.dragStart && this.camStart) {
        const dx = p.x - this.dragStart.x;
        const dy = p.y - this.dragStart.y;
        if (Math.abs(dx) > 4 || Math.abs(dy) > 4) this.pointerMoved = true;
        const zoom = this.cameras.main.zoom;
        this.cameras.main.scrollX = this.camStart.x - dx / zoom;
        this.cameras.main.scrollY = this.camStart.y - dy / zoom;
      }
      this.updateHover(p);
    });
    this.input.on('pointerup', (p: Phaser.Input.Pointer) => {
      if (!this.pointerMoved) this.handleClick(p);
      this.dragStart = undefined; this.camStart = undefined;
    });
    this.input.on('wheel', (_p: unknown, _go: unknown, _dx: number, dy: number) => {
      const cam = this.cameras.main;
      cam.setZoom(Phaser.Math.Clamp(cam.zoom - dy * 0.001, 0.35, 2.2));
    });

    this.renderBuildings(this.world.buildings);
    this.updateInfo();
  }

  public setWorld(world: WorldState) { this.world = world; this.renderBuildings(world.buildings); this.updateInfo(); }
  public setSelectedBuilding(type: BuildingTypeId | null) { this.selectedBuilding = type; }
  public getMap() { return this.map; }

  private getDefaultZoom() {
    const w = this.scale.width;
    if (w < 500) return 0.55;
    if (w < 900) return 0.75;
    return 0.9;
  }

  private tileToWorld(x: number, y: number) {
    return { x: (x - y) * (TILE_W / 2), y: (x + y) * (TILE_H / 2) };
  }
  private worldToTile(wx: number, wy: number) {
    const x = (wx / (TILE_W / 2) + wy / (TILE_H / 2)) / 2;
    const y = (wy / (TILE_H / 2) - wx / (TILE_W / 2)) / 2;
    return { x: Math.floor(x), y: Math.floor(y) };
  }

  private renderTerrain() {
    const g = this.add.graphics();
    for (let y = 0; y < this.map.height; y++) {
      for (let x = 0; x < this.map.width; x++) {
        const tile = this.map.tiles[y * this.map.width + x];
        const pos = this.tileToWorld(x, y);
        const colors = TERRAIN_COLORS[tile.terrain];
        const elev = tile.terrain === 'mountain' ? 10 : tile.terrain === 'hill' ? 6 : tile.terrain === 'forest' ? 3 : 0;
        this.drawIsoTile(g, pos.x, pos.y - elev, colors.top, colors.left, colors.right, elev);
        if (tile.terrain === 'forest') this.drawTree(g, pos.x, pos.y - elev);
        if (tile.resource === 'stone') this.drawStone(g, pos.x, pos.y - elev);
      }
    }
    g.setDepth(1);
  }

  private renderBuildings(buildings: BuildingInstance[]) {
    this.buildingGfx.clear();
    for (const b of buildings) {
      const pos = this.tileToWorld(b.x, b.y);
      const tile = this.map.tiles[b.y * this.map.width + b.x];
      const elev = tile ? (tile.terrain === 'mountain' ? 10 : tile.terrain === 'hill' ? 6 : tile.terrain === 'forest' ? 3 : 0) : 0;
      this.drawBuilding(this.buildingGfx, pos.x, pos.y - elev, b.type);
    }
  }

  private drawBuilding(g: Phaser.GameObjects.Graphics, x: number, y: number, type: BuildingTypeId) {
    const def = BUILDINGS[type];
    const color = type === 'farm' ? 0xc7a24a : type === 'lumber-camp' ? 0x8b5a2b : type === 'quarry' ? 0x8a9099 : type === 'market' ? 0xd48b4e : type === 'road' ? 0x9c8562 : type === 'house' ? 0xb07a52 : 0xa67c52;
    if (type === 'road') {
      g.fillStyle(color, 0.95);
      g.beginPath();
      g.moveTo(x, y - 8); g.lineTo(x + 20, y + 2); g.lineTo(x, y + 12); g.lineTo(x - 20, y + 2); g.closePath(); g.fillPath();
      return;
    }
    // base
    g.fillStyle(0x000000, 0.15);
    g.fillEllipse(x, y + 8, 28, 14);
    // walls
    g.fillStyle(color, 1);
    g.fillRect(x - 12, y - 18, 24, 20);
    g.fillStyle(Phaser.Display.Color.IntegerToColor(color).darken(20).color, 1);
    g.fillRect(x - 12, y - 18, 12, 20);
    // roof
    g.fillStyle(0x6f4a2f, 1);
    g.beginPath();
    g.moveTo(x - 16, y - 18); g.lineTo(x, y - 30); g.lineTo(x + 16, y - 18); g.closePath(); g.fillPath();
    // door
    g.fillStyle(0x3f2a1e, 1);
    g.fillRect(x - 3, y - 6, 6, 8);
    if (def?.category === 'agriculture') {
      g.fillStyle(0x8dcf6a, 0.8);
      g.fillEllipse(x + 18, y + 4, 14, 8);
    }
  }

  private drawIsoTile(g: Phaser.GameObjects.Graphics, x: number, y: number, top: number, left: number, right: number, height: number) {
    const hw = TILE_W / 2, hh = TILE_H / 2;
    g.fillStyle(top, 1);
    g.beginPath(); g.moveTo(x, y - hh); g.lineTo(x + hw, y); g.lineTo(x, y + hh); g.lineTo(x - hw, y); g.closePath(); g.fillPath();
    if (height > 0) {
      g.fillStyle(left, 1);
      g.beginPath(); g.moveTo(x - hw, y); g.lineTo(x, y + hh); g.lineTo(x, y + hh + height); g.lineTo(x - hw, y + height); g.closePath(); g.fillPath();
      g.fillStyle(right, 1);
      g.beginPath(); g.moveTo(x + hw, y); g.lineTo(x, y + hh); g.lineTo(x, y + hh + height); g.lineTo(x + hw, y + height); g.closePath(); g.fillPath();
    }
    g.lineStyle(1, 0xffffff, 0.04);
    g.beginPath(); g.moveTo(x, y - hh); g.lineTo(x + hw, y); g.lineTo(x, y + hh); g.lineTo(x - hw, y); g.closePath(); g.strokePath();
  }

  private drawTree(g: Phaser.GameObjects.Graphics, x: number, y: number) {
    g.fillStyle(0x5b3a29, 1); g.fillRect(x - 2, y - 2, 4, 8);
    g.fillStyle(0x2f7a45, 1); g.fillCircle(x, y - 8, 7);
    g.fillStyle(0x4ca162, 0.9); g.fillCircle(x - 2, y - 10, 4);
  }
  private drawGhostBuilding(g: Phaser.GameObjects.Graphics, x: number, y: number, type: BuildingTypeId, valid: boolean) {
    const color = valid ? 0x7ddc8a : 0xe06b6b;
    if (type === 'road') {
      g.fillStyle(color, 0.45);
      g.beginPath(); g.moveTo(x, y - 8); g.lineTo(x + 20, y + 2); g.lineTo(x, y + 12); g.lineTo(x - 20, y + 2); g.closePath(); g.fillPath();
      return;
    }
    g.fillStyle(color, 0.35);
    g.fillRect(x - 12, y - 18, 24, 20);
    g.fillStyle(color, 0.45);
    g.beginPath(); g.moveTo(x - 16, y - 18); g.lineTo(x, y - 30); g.lineTo(x + 16, y - 18); g.closePath(); g.fillPath();
  }

  private drawStone(g: Phaser.GameObjects.Graphics, x: number, y: number) {
    g.fillStyle(0x9aa0a6, 1); g.fillEllipse(x, y + 2, 10, 6);
    g.fillStyle(0xbfc5cc, 0.8); g.fillEllipse(x - 2, y, 6, 4);
  }

  private handleClick(p: Phaser.Input.Pointer) {
    const wp = this.cameras.main.getWorldPoint(p.x, p.y);
    const t = this.worldToTile(wp.x, wp.y);
    if (t.x < 0 || t.y < 0 || t.x >= this.map.width || t.y >= this.map.height) return;
    const tile = this.map.tiles[t.y * this.map.width + t.x];
    this.onTileClick?.(t.x, t.y, tile);
  }

  private updateHover(p: Phaser.Input.Pointer) {
    const wp = this.cameras.main.getWorldPoint(p.x, p.y);
    const t = this.worldToTile(wp.x, wp.y);
    this.hoverGfx.clear();
    if (t.x < 0 || t.y < 0 || t.x >= this.map.width || t.y >= this.map.height) { this.updateInfo(); return; }
    const pos = this.tileToWorld(t.x, t.y);
    const tile = this.map.tiles[t.y * this.map.width + t.x];
    const elev = tile.terrain === 'mountain' ? 10 : tile.terrain === 'hill' ? 6 : tile.terrain === 'forest' ? 3 : 0;
    const hw = TILE_W / 2, hh = TILE_H / 2; const y0 = pos.y - elev;
    const existing = this.world.buildings.find((bb) => bb.x === t.x && bb.y === t.y);
    let valid = true;
    if (this.selectedBuilding) {
      valid = canPlaceBuilding(this.selectedBuilding, tile.terrain, !!existing, this.world.treasury, this.world.resources, this.world.era).ok;
    }
    const color = this.selectedBuilding ? (valid ? 0x7ddc8a : 0xe06b6b) : 0xefc86e;
    this.hoverGfx.lineStyle(2, color, 0.95);
    this.hoverGfx.beginPath(); this.hoverGfx.moveTo(pos.x, y0 - hh); this.hoverGfx.lineTo(pos.x + hw, y0); this.hoverGfx.lineTo(pos.x, y0 + hh); this.hoverGfx.lineTo(pos.x - hw, y0); this.hoverGfx.closePath(); this.hoverGfx.strokePath();
    if (this.selectedBuilding) {
      this.hoverGfx.fillStyle(color, valid ? 0.18 : 0.16);
      this.hoverGfx.fillPath();
      this.drawGhostBuilding(this.hoverGfx, pos.x, y0, this.selectedBuilding, valid);
    }
    const b = this.world.buildings.find((bb) => bb.x === t.x && bb.y === t.y);
    const bName = b ? ` · ${BUILDINGS[b.type]?.name ?? b.type}` : '';
    this.infoText.setText(`${this.world.city.cityName} · ${this.world.country.countryName}\nTile ${t.x},${t.y} · ${tile.terrain}${tile.resource ? ` · ${tile.resource}` : ''}${bName}`);
  }

  private updateInfo() {
    this.infoText.setText(`${this.world.city.cityName} · ${this.world.country.countryName}\nSeed: ${this.world.settings.seed}`);
  }
}
