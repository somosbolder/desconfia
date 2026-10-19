import * as Phaser from "phaser";
import { LayoutConfig } from "../constants/LayoutConfig";
import type { CarryableItem } from "../objects/interactives/CarryableItem";
import { DraggableItem } from "../objects/interactives/DraggableItem";
import type { InteractiveType } from "../types/InteractiveTypes";
import { TiledUtils } from "../utils/TiledUtils";
import {
  getInteractionConfig,
  type InteractionPoint,
  resolveInteractionPoint,
} from "./placeholderInteraction";

export interface PlaceholderInstance {
  area: Phaser.Geom.Rectangle;
  instanceId: string;
  type: InteractiveType;
  id: string | string[];
  options?: string[];
  state?: Record<string, unknown>;
  hintSprite?: Phaser.GameObjects.GameObject;
  isFilled?: boolean;
  isLocked?: boolean;
  filledTexture?: string;
  filledScale?: number;
  yOffset?: number;
}

export interface PlaceholderConfig {
  x: number;
  y: number;
  width: number;
  height: number;
  instanceId: string;
  type: InteractiveType;
  id: string | string[];
  options?: string[];
  state?: Record<string, unknown>;
  scale?: number;
  texture?: string;
  alpha?: number;
  isLocked?: boolean;
  filledTexture?: string;
  filledScale?: number;
  yOffset?: number;
  /** Drawn as a draggable the player pushes, standing on its Tiled point. */
  pushable?: boolean;
  /** Width of the pushable's collision body, in texture px. Defaults to the frame. */
  bodyWidth?: number;
}

export class PlaceholderSystem {
  private placeholders: PlaceholderInstance[] = [];
  private scene: Phaser.Scene;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
  }

  public registerAllFromLayer(
    layer: Phaser.Tilemaps.ObjectLayer,
    scale: number = LayoutConfig.GAME.MAP_SCALE,
  ) {
    if (!layer?.objects) return;

    layer.objects.forEach((obj) => {
      // Only process objects of class 'PlaceholderInstance'
      if (obj.type !== "PlaceholderInstance") return;

      const typeStr = TiledUtils.getProperty(obj, "type");
      const rawProp = TiledUtils.getProperty(obj, "id");
      const rawScale = TiledUtils.getProperty(obj, "scale");
      const customTexture = TiledUtils.getProperty(obj, "texture");
      const rawAlpha = TiledUtils.getProperty(obj, "alpha");
      const filledTexture = TiledUtils.getProperty(obj, "filledTexture");
      const rawFilledScale = TiledUtils.getProperty(obj, "filledScale");
      const rawYOffset = TiledUtils.getProperty(obj, "yOffset");
      const isLocked = TiledUtils.getBoolProperty(obj, "is_locked");
      const pushable = TiledUtils.getBoolProperty(obj, "pushable");
      const rawBodyWidth = TiledUtils.getProperty(obj, "bodyWidth");
      const targetId = TiledUtils.parseTargetIds(rawProp);
      const rawOptions = TiledUtils.getProperty(obj, "options");
      const parsedOptions = rawOptions
        ? TiledUtils.parseTargetIds(rawOptions)
        : undefined;
      const options = Array.isArray(parsedOptions) ? parsedOptions : undefined;
      const scaled = TiledUtils.scaleCoords(obj, scale);

      this.registerPlaceholder({
        x: scaled.x,
        y: scaled.y,
        width: scaled.width,
        height: scaled.height,
        instanceId: obj.name || Phaser.Math.RND.uuid(),
        type: typeStr as InteractiveType,
        id: targetId,
        options,
        state: {},
        scale: rawScale !== undefined ? Number(rawScale) : undefined,
        texture: customTexture as string | undefined,
        alpha: rawAlpha !== undefined ? Number(rawAlpha) : undefined,
        filledTexture: filledTexture as string | undefined,
        filledScale:
          rawFilledScale !== undefined ? Number(rawFilledScale) : undefined,
        yOffset: rawYOffset !== undefined ? Number(rawYOffset) : undefined,
        isLocked,
        pushable,
        bodyWidth:
          rawBodyWidth !== undefined ? Number(rawBodyWidth) : undefined,
      });
    });
  }

  public registerPlaceholder(config: PlaceholderConfig) {
    const minSize = 128;
    const finalWidth = config.width || minSize;
    const finalHeight = config.height || minSize;

    const rect = new Phaser.Geom.Rectangle(
      config.x - (config.width === 0 ? finalWidth / 2 : 0),
      config.y - (config.height === 0 ? finalHeight / 2 : 0),
      finalWidth,
      finalHeight,
    );

    const instance: PlaceholderInstance = {
      area: rect,
      instanceId: config.instanceId,
      type: config.type,
      id: config.id,
      options: config.options,
      state: config.state || {},
      isFilled: false,
      isLocked: config.isLocked ?? false,
      filledTexture: config.filledTexture,
      filledScale: config.filledScale,
      yOffset: config.yOffset,
    };

    const primaryId = Array.isArray(config.id) ? config.id[0] : config.id;

    {
      let textureKey = "placeholder";
      if (config.texture) {
        textureKey = config.texture;
      } else if (primaryId) {
        textureKey = `${primaryId}_ph`;
      }
      // Terminals without their own art yet fall back to the question mark.
      if (!this.scene.textures.exists(textureKey)) {
        textureKey = "placeholder";
      }

      const x = rect.centerX;
      const y = rect.centerY + (config.yOffset ?? 0);
      const placeholder = config.pushable
        ? this.createPushable(config, x, y, textureKey)
        : this.scene.add.sprite(x, y, textureKey, 0);
      let scale = 1;
      if (config.scale !== undefined && !Number.isNaN(config.scale)) {
        scale = config.scale;
      }
      placeholder.setScale(scale);
      placeholder.setAlpha(config.alpha !== undefined ? config.alpha : 0.45);
      placeholder.setDepth(10);

      if (
        textureKey === "placeholder" &&
        this.scene.anims.exists("placeholder_hint_anim")
      ) {
        placeholder.play("placeholder_hint_anim", true);
      }

      instance.hintSprite = placeholder;
    }

    if (instance.isLocked) {
      this.setHintSpriteVisible(instance.hintSprite, false);
    }

    this.placeholders.push(instance);
  }

  /**
   * A pushable placeholder stands on its Tiled point, like the sculptures of
   * the gameplate: the player grabs it by its feet, and it rests on the floor.
   */
  private createPushable(
    config: PlaceholderConfig,
    x: number,
    y: number,
    texture: string,
  ): DraggableItem {
    const item = new DraggableItem(this.scene, {
      x,
      y,
      texture,
      frame: 0,
      id: config.instanceId,
      name: config.instanceId,
      type: config.type,
    });
    item.setOrigin(0.5, 1);
    // The body takes the drawing's width, not the frame's, so the item stops
    // at a wall where its art does.
    (item.body as Phaser.Physics.Arcade.Body).setSize(
      config.bodyWidth ?? item.width,
      item.height,
    );
    return item;
  }

  public isOverPlaceholder(
    x: number,
    y: number,
    item: DraggableItem | CarryableItem,
  ): PlaceholderInstance | null {
    const SNAP_THRESHOLD = 150;

    for (const p of this.placeholders) {
      const checkY = y;

      const isInside = Phaser.Geom.Rectangle.Contains(p.area, x, checkY);

      const dist = Phaser.Math.Distance.Between(
        x,
        checkY,
        p.area.centerX,
        p.area.centerY,
      );
      const isCloseEnough = dist < SNAP_THRESHOLD;

      if (isInside || isCloseEnough) {
        if (p.isFilled) continue;
        if (p.isLocked) continue;
        if (item.interactiveType !== p.type) continue;

        const isMatch = Array.isArray(p.id)
          ? p.id.includes(item.itemId)
          : item.itemId === p.id;

        if (!isMatch) {
          continue;
        }
        return p;
      }
    }
    return null;
  }

  public handleDrop(item: DraggableItem | CarryableItem): {
    snapped: boolean;
    mismatch?: boolean;
    placeholder?: PlaceholderInstance | null;
  } {
    const placeholder = this.isOverPlaceholder(item.x, item.y, item);

    if (placeholder) {
      item.x = placeholder.area.centerX;

      if (placeholder.yOffset !== undefined) {
        item.y = placeholder.area.centerY + placeholder.yOffset;
      } else {
        item.y = placeholder.area.centerY;
      }

      item.disableInteractive();

      if (placeholder.hintSprite) {
        if (placeholder.hintSprite instanceof Phaser.GameObjects.Sprite) {
          placeholder.hintSprite.stop();
        }
        placeholder.hintSprite.destroy();
        placeholder.hintSprite = undefined;
      }

      const body = item.body as Phaser.Physics.Arcade.Body;
      if (body) {
        body.setAllowGravity(false);
        body.setImmovable(true);
        body.setVelocity(0, 0);
        body.checkCollision.none = true;
      }

      placeholder.isFilled = true;

      return { snapped: true, placeholder };
    }

    let nearbyMismatch = false;
    for (const p of this.placeholders) {
      if (p.isFilled) continue;
      const checkY = item.y;

      const dist = Phaser.Math.Distance.Between(
        item.x,
        checkY,
        p.area.centerX,
        p.area.centerY,
      );
      if (dist < 150 && p.type === item.interactiveType) {
        nearbyMismatch = true;
        break;
      }
    }

    if (nearbyMismatch) {
      return {
        snapped: false,
        mismatch: true,
        placeholder: this.getNearbyPlaceholder(item.x, item.y, 150),
      };
    }

    return { snapped: false };
  }

  public getNearbyPlaceholder(
    x: number,
    y: number,
    maxDistance: number = 100,
    type?: InteractiveType,
  ): PlaceholderInstance | null {
    let closest: PlaceholderInstance | null = null;
    let minDist = maxDistance;

    for (const p of this.placeholders) {
      if (p.isFilled) continue;
      if (p.isLocked) continue;
      if (type && p.type !== type) continue;

      const dist = Phaser.Math.Distance.Between(
        x,
        y,
        p.area.centerX,
        p.area.centerY,
      );
      if (dist < minDist) {
        minDist = dist;
        closest = p;
      }
    }
    return closest;
  }

  public getInteractionPoint(p: PlaceholderInstance): InteractionPoint {
    const area = {
      centerX: p.area.centerX,
      centerY: p.area.centerY,
      top: p.area.top,
      height: p.area.height,
    };

    const sprite = p.hintSprite;
    const spriteMetrics =
      sprite instanceof Phaser.GameObjects.Sprite
        ? {
            x: sprite.x,
            y: sprite.y,
            displayWidth: sprite.displayWidth,
            displayHeight: sprite.displayHeight,
            originX: sprite.originX,
            originY: sprite.originY,
          }
        : undefined;

    return resolveInteractionPoint(area, spriteMetrics, p.type);
  }

  public getNearbyInteractable(
    x: number,
    y: number,
    type: InteractiveType,
  ): PlaceholderInstance | null {
    const { range } = getInteractionConfig(type);
    let closest: PlaceholderInstance | null = null;
    let minDist = range;

    for (const p of this.placeholders) {
      if (p.isFilled) continue;
      if (p.type !== type) continue;

      const point = this.getInteractionPoint(p);
      const dist = Phaser.Math.Distance.Between(x, y, point.x, point.y);
      if (dist < minDist) {
        minDist = dist;
        closest = p;
      }
    }
    return closest;
  }

  public getAll(): PlaceholderInstance[] {
    return this.placeholders;
  }

  /** The sprites of the placeholders the map marks as pushable. */
  public getPushables(): DraggableItem[] {
    return this.placeholders.flatMap((p) =>
      p.hintSprite instanceof DraggableItem ? [p.hintSprite] : [],
    );
  }

  public getPlaceholderByInstanceId(
    instanceId: string,
  ): PlaceholderInstance | null {
    return this.placeholders.find((p) => p.instanceId === instanceId) || null;
  }

  public unlockByInstanceId(instanceId: string): void {
    const p = this.getPlaceholderByInstanceId(instanceId);
    if (!p) return;
    p.isLocked = false;
    this.setHintSpriteVisible(p.hintSprite, true);
  }

  private setHintSpriteVisible(
    hintSprite: Phaser.GameObjects.GameObject | undefined,
    visible: boolean,
  ): void {
    if (
      hintSprite instanceof Phaser.GameObjects.Sprite ||
      hintSprite instanceof Phaser.GameObjects.Image ||
      hintSprite instanceof Phaser.GameObjects.Container
    ) {
      hintSprite.setVisible(visible);
    }
  }

  public lockPlaceholder(instanceId: string) {
    const p = this.getPlaceholderByInstanceId(instanceId);
    if (p) {
      if (p.hintSprite) {
        if (p.hintSprite instanceof Phaser.GameObjects.Sprite) {
          p.hintSprite.stop();
        }
        p.hintSprite.destroy();
        p.hintSprite = undefined;
      }
      p.isFilled = true;
    }
  }
  public checkCategoryCompletion(type: InteractiveType): boolean {
    const categoryPlaceholders = this.placeholders.filter(
      (p) => p.type === type,
    );
    if (categoryPlaceholders.length === 0) return true;

    return categoryPlaceholders.every((p) => p.isFilled);
  }

  public getCategoryProgress(type: InteractiveType): {
    filled: number;
    total: number;
  } {
    const categoryPlaceholders = this.placeholders.filter(
      (p) => p.type === type,
    );

    const total = categoryPlaceholders.length;
    const filled = categoryPlaceholders.filter((p) => p.isFilled).length;
    return { filled, total };
  }

  public pulseNearestPlaceholder(
    x: number,
    y: number,
    radius: number = 300,
    type?: InteractiveType,
  ): void {
    const placeholder = this.getNearbyPlaceholder(x, y, radius, type);
    if (!placeholder) return;

    const sprite = placeholder.hintSprite;
    if (!sprite) return;

    const targets: (Phaser.GameObjects.Sprite | Phaser.GameObjects.Image)[] =
      [];

    if (sprite instanceof Phaser.GameObjects.Container) {
      for (const child of sprite.getAll()) {
        if (
          child instanceof Phaser.GameObjects.Sprite ||
          child instanceof Phaser.GameObjects.Image
        ) {
          targets.push(child);
        }
      }
    } else if (
      sprite instanceof Phaser.GameObjects.Sprite ||
      sprite instanceof Phaser.GameObjects.Image
    ) {
      targets.push(sprite);
    }

    if (targets.length === 0) return;

    const alreadyTweening = targets.some((t) =>
      this.scene.tweens.isTweening(t),
    );
    if (alreadyTweening) return;

    for (const target of targets) {
      const originalAlpha = target.alpha;
      const pulseAlpha =
        originalAlpha >= 0.6
          ? originalAlpha * 0.5
          : Math.min(originalAlpha + 0.25, 1);

      this.scene.tweens.add({
        targets: target,
        alpha: { from: originalAlpha, to: pulseAlpha },
        duration: 500,
        yoyo: true,
        repeat: 2,
        ease: "Sine.easeInOut",
        onComplete: () => {
          target.setAlpha(originalAlpha);
        },
      });
    }
  }
}
