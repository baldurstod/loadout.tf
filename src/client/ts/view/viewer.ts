import { vec3 } from 'gl-matrix';
import { CanvasAttributes, CanvasLayout, CanvasView, clamp, Composer, CrosshatchPass, FullScreenQuad, GrainPass, Graphics, GraphicsEvents, MeshFlatMaterial, OldMoviePass, OrbitGizmo, PalettePass, PixelatePass, RenderPass, SaturatePass, setCustomIncludeSource, ShaderManager, ShaderToyMaterial, ShaderType, SketchPass, TextureManager, WebGLStats } from 'harmony-3d';
import { CropTool, CropToolSizeEvent, CropToolToolbarEvent } from 'harmony-3d-utils';
import { addNotificationI18n, NotificationType, OptionsManager, OptionsManagerEvent, OptionsManagerEvents, saveFile, ShortcutHandler, writeBlobToClipboard } from 'harmony-browser-utils';
import { cancelSVG, contentCopySVG, saveSVG, videocamSVG } from 'harmony-svg';
import { JSONObject } from 'harmony-types';
import { createElement, createShadowRoot, display, txtToSVGImageElement } from 'harmony-ui';
import { Tf2CharacterManager } from 'loadout';
import viewerCSS from '../../css/viewer.css';
import viewer2CSS from '../../css/viewer2.css';
import { LOADOUT_LAYOUT, MAIN_CANVAS, RECORDER_DEFAULT_FILENAME, SHADERTOY_DIRECTORY } from '../constants';
import { Controller, SetBackgroundType } from '../controller';
import { BackgroundType } from '../enums';
import { weaponLayout } from '../loadout/comparewarpaints';
import { loadoutColorBackground, loadoutScene, orbitCamera, orbitCameraControl } from '../loadout/scene';
import { getShaderToy } from '../utils/shadertoy';

const PICTURE_NAME = 'loadout.png';

export class Viewer {
	#shadowRoot?: ShadowRoot;
	//#htmlElement!: HTMLElement;
	#htmlCanvas!: HTMLCanvasElement;
	#mainCanvas: CanvasAttributes | null = null;
	#htmlCanvasFps?: HTMLElement;
	//#orbitControl;
	#composer = new Composer();
	#pixelatePass = new PixelatePass({ camera: orbitCamera });
	#grainPass = new GrainPass(orbitCamera);
	#saturatePass = new SaturatePass(orbitCamera);
	#crosshatchPass = new CrosshatchPass(orbitCamera);
	#palettePass = new PalettePass(orbitCamera);
	#sketchPass = new SketchPass(orbitCamera);
	#oldMoviePass = new OldMoviePass(orbitCamera);
	#shaderToyBackground?: FullScreenQuad;
	#pictureBackground?: FullScreenQuad;
	#recording = false;
	#recordingCrop = false;
	#showFps = false;
	#orbitGizmo = new OrbitGizmo();
	#cropTool: CropTool;
	#stopVideo?: ((filename: string) => void) | null;


	constructor() {
		this.#cropTool = new CropTool({
			buttons: [
				{
					name: 'save',
					img: txtToSVGImageElement(saveSVG)!,
				},
				{
					name: 'copy',
					img: txtToSVGImageElement(contentCopySVG)!,
				},
				{
					name: 'record',
					img: txtToSVGImageElement(videocamSVG)!,
				},
				{
					name: 'cancel',
					img: txtToSVGImageElement(cancelSVG)!,
				},
			],
			adoptStyle: viewer2CSS,
		});
		this.#initPostProcessing();
		this.#initListeners();
		//this.#orbitControl = new OrbitControl(loadoutCamera);
		orbitCamera.setPosition([100, 0, 40]);
		orbitCameraControl.setTargetPosition([0, 0, 40]);
		this.#initRenderer();

		this.#orbitGizmo.orbitControl = orbitCameraControl;
	}

	#initHTML(): HTMLElement {
		this.#mainCanvas = Graphics.addCanvas({
			name: MAIN_CANVAS,
			layouts: [
				new CanvasLayout(LOADOUT_LAYOUT,
					[
						new CanvasView({
							name: 'main',
							scene: loadoutScene,
							composer: this.#composer,
						}),
					],
				),
				weaponLayout,
			],
			autoResize: true,
			useLayout: LOADOUT_LAYOUT,
		});

		this.#cropTool.setCanvas(this.#mainCanvas!.canvas);
		this.#cropTool.addEventListener('cancel', () => this.#cropPictureCancel());
		this.#cropTool.addEventListener('enter', event => { void this.#cropPictureToClipBoard(event.detail) });
		this.#cropTool.addEventListener('toolbarclick', event => { void this.#cropPictureToolbar(event.detail) });

		if (this.#mainCanvas) {
			this.#htmlCanvas = this.#mainCanvas.canvas;
			ShortcutHandler.addContext('3dview', this.#htmlCanvas);
		} else {
			// TODO: display error
		}


		this.#shadowRoot = createShadowRoot('div', {
			adoptStyle: viewerCSS,
			childs: [
				this.#htmlCanvas,
				this.#htmlCanvasFps = createElement('div', { class: 'fps' }),
				this.#orbitGizmo.getHtmlElement(),
			],
		});
		return this.#shadowRoot?.host as HTMLElement;
	}

	#initListeners(): void {
		Controller.addEventListener('setbackgroundtype', (event: Event) => {
			const type = (event as CustomEvent<SetBackgroundType>).detail.type;
			const param = (event as CustomEvent<SetBackgroundType>).detail.param;

			this.#shaderToyBackground?.setVisible(false);
			this.#pictureBackground?.setVisible(false);

			switch (type) {
				case BackgroundType.None:
					loadoutScene.background = null;
					break;
				case BackgroundType.SolidColor:
					loadoutScene.background = loadoutColorBackground;
					break;
				case BackgroundType.ShaderToy:
					void this.#setupShaderToyBackground(param as string);
					break;
				case BackgroundType.Picture:
					this.#setupPictureBackground(param as FileList);
					break;

				default:
					break;
			}
		});

		Controller.addEventListener('togglevideo', event => this.#toggleVideo((event as CustomEvent<boolean>).detail));

		Controller.addEventListener('savepicture', () => { void this.#savePicture() });
		Controller.addEventListener('croppicture', () => { void this.#cropPicture() });
		Controller.addEventListener('copypicture', () => { void this.#copyPicture() });

		Controller.addEventListener('uselayout', (event: Event) => this.#useLayout((event as CustomEvent<string>).detail));

		Controller.addEventListener('sceneexplorervisible', (event: Event) => {
			display(this.#orbitGizmo.getHtmlElement(), (event as CustomEvent<boolean>).detail);
		});

		ShortcutHandler.addEventListener('app.shortcuts.video.togglerecording', () => this.#toggleVideo(!this.#recording));

		GraphicsEvents.addEventListener('tick', () => {

			if (this.#showFps && this.#htmlCanvasFps) {
				this.#htmlCanvasFps.innerText = String(WebGLStats.getFps());
			}

		});

		OptionsManagerEvents.addEventListener('engine.debug.showfps', (event: Event) => {
			this.#showFps = (event as CustomEvent<OptionsManagerEvent<boolean>>).detail.value;
			if (this.#htmlCanvasFps) {
				this.#htmlCanvasFps.innerText = '';
			}
		});

		OptionsManagerEvents.addEventListener('app.postprocessing.enabled', (event: Event) => this.#composer && (this.#composer.enabled = (event as CustomEvent<OptionsManagerEvent<boolean>>).detail.value));
		OptionsManagerEvents.addEventListener('app.postprocessing.pixelate.enabled', (event: Event) => this.#pixelatePass.enabled = (event as CustomEvent<OptionsManagerEvent<boolean>>).detail.value);
		OptionsManagerEvents.addEventListener('app.postprocessing.pixelate.params.tiles', (event: Event) => this.#pixelatePass.setHorizontalTiles((event as CustomEvent<OptionsManagerEvent<number>>).detail.value));
		OptionsManagerEvents.addEventListener('app.postprocessing.pixelate.params.style', (event: Event) => this.#pixelatePass.setPixelStyle((event as CustomEvent<OptionsManagerEvent<number>>).detail.value));

		OptionsManagerEvents.addEventListener('app.postprocessing.saturate.enabled', (event: Event) => this.#saturatePass.enabled = (event as CustomEvent<OptionsManagerEvent<boolean>>).detail.value);
		OptionsManagerEvents.addEventListener('app.postprocessing.saturate.params.saturation', (event: Event) => this.#saturatePass.setSaturation((event as CustomEvent<OptionsManagerEvent<number>>).detail.value));

		OptionsManagerEvents.addEventListener('app.postprocessing.crosshatch.enabled', (event: Event) => this.#crosshatchPass.enabled = (event as CustomEvent<OptionsManagerEvent<boolean>>).detail.value);

		OptionsManagerEvents.addEventListener('app.postprocessing.palette.enabled', (event: Event) => this.#palettePass.enabled = (event as CustomEvent<OptionsManagerEvent<boolean>>).detail.value);

		OptionsManagerEvents.addEventListener('app.postprocessing.grain.enabled', (event: Event) => this.#grainPass.enabled = (event as CustomEvent<OptionsManagerEvent<boolean>>).detail.value);
		OptionsManagerEvents.addEventListener('app.postprocessing.grain.params.intensity', (event: Event) => this.#grainPass.setIntensity((event as CustomEvent<OptionsManagerEvent<number>>).detail.value));

		OptionsManagerEvents.addEventListener('app.postprocessing.sketch.enabled', (event: Event) => this.#sketchPass.enabled = (event as CustomEvent<OptionsManagerEvent<boolean>>).detail.value);

		OptionsManagerEvents.addEventListener('app.postprocessing.oldmovie.enabled', (event: Event) => this.#oldMoviePass.enabled = (event as CustomEvent<OptionsManagerEvent<boolean>>).detail.value);
	}

	async #setupShaderToyBackground(shaderName: string): Promise<void> {
		if (!this.#shaderToyBackground) {
			this.#shaderToyBackground = new FullScreenQuad();
			this.#shaderToyBackground.hideInExplorer = true;
			this.#shaderToyBackground.castShadow = false;
			this.#shaderToyBackground.receiveShadow = false;

			loadoutScene.addChild(this.#shaderToyBackground);


			const material = new ShaderToyMaterial();
			this.#shaderToyBackground.setMaterial(material);
		} else {
			this.#shaderToyBackground.setVisible(undefined);
		}

		const shaderToy = await getShaderToy(shaderName);
		if (!shaderToy) {
			return;
		}

		if (typeof shaderToy == 'object') {
			const defines = (shaderToy).defines as JSONObject;
			if (defines) {
				for (const key in defines) {
					this.#shaderToyBackground.setDefine(key, defines[key] as string);
				}
			}
			shaderName = (shaderToy).name as string;
			//hide(this.#htmlShaderToyLink);
		} else {
			shaderName = shaderToy;
		}

		setCustomIncludeSource('shadertoy_code', await (await fetch(SHADERTOY_DIRECTORY + shaderName)).text(), ShaderType.Fragment);
		ShaderManager.resetShadersSource();
		Graphics.invalidateShaders();
	}

	#setupPictureBackground(files?: FileList | null): void {

		if (!this.#pictureBackground) {
			this.#pictureBackground = new FullScreenQuad();
			loadoutScene.addChild(this.#pictureBackground);

			const material = new MeshFlatMaterial();
			this.#pictureBackground.setMaterial(material);
			material.setDefine('USE_COLOR_MAP');
			material.setDefine('SKIP_LIGHTING');
			material.setDefine('ALWAYS_BEHIND');
			//texture.setParameters(Graphics.glContext, GL_TEXTURE_2D);
		} else {
			this.#pictureBackground.setVisible(undefined);
		}

		if (files) {
			for (const file of files) {
				// Only process image files.
				if (!file.type.match('image.*')) {
					continue;
				}

				const reader = new FileReader();
				reader.onload = (): void => {
					const image = new Image();
					image.onload = async (): Promise<void> => {
						this.#pictureBackground!.getMaterial().setUniformValue('colorMap', await TextureManager.createTextureFromImage({
							image,
							flipY: true,
							webgpuDescriptor: {
								size: {
									width: image.naturalWidth,
									height: image.naturalHeight,
								},
								format: 'rgba8unorm',
								usage: GPUTextureUsage.TEXTURE_BINDING,
							}
						}));
					}
					image.src = reader.result as string;
				};
				reader.readAsDataURL(file);
			}
		}
	}

	#toggleVideo(recording: boolean): void {
		this.#recording = recording;
		if (recording) {
			this.#startRecording();
		} else {
			this.stopRecording();
		}
	}

	#startRecording(): void {
		Graphics.startRecording(60, OptionsManager.getItem('app.videorecording.bitrate') as number, this.#htmlCanvas);
		if (this.#mainCanvas) {
			const pictureSize = this.#getPictureSize();
			if (pictureSize) {
				this.#mainCanvas.autoResize = false;
				this.#mainCanvas.width = pictureSize.w;
				this.#mainCanvas.height = pictureSize.h;
			}
		}
	}

	stopRecording(fileName = RECORDER_DEFAULT_FILENAME): void {
		Graphics.stopRecording(fileName);
		if (this.#mainCanvas) {
			this.#mainCanvas.autoResize = true;
		}
	}

	#getPictureSize(): { w: number, h: number } | null {
		const option = OptionsManager.getItem('app.picture.size') as string;
		if (option) {
			const regexSize = /(\d*)[\*|x|\X](\d*)/i;
			const result = regexSize.exec(option);
			if (result && result[1] && result[2]) {
				return { w: Number(result[1]), h: Number(result[2]) };
			}
		}
		return null;
	}

	#initRenderer(): void {
		/*
		Graphics.initCanvas({
			useOffscreenCanvas: true,
			autoResize: true,
			webGL: {
				alpha: true,
				preserveDrawingBuffer: true,
				premultipliedAlpha: false
			}
		});
		*/
		/*
				GraphicsEvents.addEventListener('tick', (event: Event) => {
					WebGLStats.tick();
						Graphics.renderMultiCanvas((event as CustomEvent<GraphicTickEvent>).detail.delta);
						/**
					} else {
						if (this.#composer?.enabled) {
							this.#composer.render((event as CustomEvent<GraphicTickEvent>).detail.delta, {});
						} else {
							Graphics.render(loadoutScene, loadoutScene.activeCamera!, (event as CustomEvent<GraphicTickEvent>).detail.delta, {});
						}
					}
					* /
				});
				*/

		//ContextObserver.observe(GraphicsEvents, loadoutCamera);
		//Graphics.play();
	}

	getHTMLElement(): HTMLElement {
		return this.#shadowRoot?.host as (HTMLElement | undefined) ?? this.#initHTML();
	}

	#initPostProcessing(): void {
		const renderPass = new RenderPass(loadoutScene, orbitCamera);

		//const copyPass = new CopyPass(orbitCamera);

		this.#composer.addPass(renderPass);
		this.#composer.addPass(this.#grainPass);
		this.#composer.addPass(this.#saturatePass);
		this.#composer.addPass(this.#crosshatchPass);
		this.#composer.addPass(this.#palettePass);
		this.#composer.addPass(this.#sketchPass);
		this.#composer.addPass(this.#pixelatePass);
		this.#composer.addPass(this.#oldMoviePass);
		//this.#composer.addPass(copyPass);

		this.#composer.enabled = OptionsManager.getItem('app.postprocessing.enabled') as boolean;
	}

	/*
	setCameraTarget(target: vec3): void {
		this.#orbitControl.target.setPosition(target);
	}

	getCameraTarget(): vec3 {
		return this.#orbitControl.target.getPosition();
	}
	*/
	async #savePicture(): Promise<void> {
		const value = this.#getPictureSize();
		this.#showHighLights(false);
		await Graphics.exportCanvas(MAIN_CANVAS, PICTURE_NAME, value?.w, value?.h);
		this.#showHighLights(true);
	}

	async #cropPicture(): Promise<void> {
		const boundingBox = (await Tf2CharacterManager.getCurrentCharacter()?.getModel())?.getBoundingBox();

		let left: number | undefined;
		let top: number | undefined;
		let width: number | undefined;
		let height: number | undefined;

		// If we have a bounding box, use it to set the default crop dimensions
		if (boundingBox) {
			// Get all vertices of the bounding box
			const coords: vec3[] = []
			for (let i = 0; i < 8; i++) {
				coords.push(vec3.fromValues(
					(i % 2 < 1) ? boundingBox.min[0] : boundingBox.max[0],
					(i % 4 < 2) ? boundingBox.min[1] : boundingBox.max[1],
					(i < 4) ? boundingBox.min[2] : boundingBox.max[2],
				));
			}

			const pos = vec3.create();
			const mat = orbitCamera.getViewProjectionMatrix();


			let minX = Infinity;
			let maxX = -Infinity;
			let minY = Infinity;
			let maxY = -Infinity;

			// Project the bounding box vertices in camera space and get the min/max position in that space
			for (let i = 0; i < 8; i++) {
				vec3.transformMat4(pos, coords[i]!, mat);
				// Transform Y coord from camera space (Y up) to canvas space (Y down)
				pos[1] = -pos[1];

				if (pos[0] > maxX) {
					maxX = pos[0];
				}
				if (pos[0] < minX) {
					minX = pos[0];
				}
				if (pos[1] > maxY) {
					maxY = pos[1];
				}
				if (pos[1] < minY) {
					minY = pos[1];
				}
			}

			// The coordinate are in -1..1 format. Normalize them in the 0..1 format
			minX = clamp(minX * 0.5 + 0.5, 0, 1);
			maxX = clamp(maxX * 0.5 + 0.5, 0, 1);
			minY = clamp(minY * 0.5 + 0.5, 0, 1);
			maxY = clamp(maxY * 0.5 + 0.5, 0, 1);


			const canvasWidth = this.#mainCanvas!.canvas.width;
			const canvasHeight = this.#mainCanvas!.canvas.height;

			left = minX * canvasWidth;
			top = minY * canvasHeight;
			width = (maxX - minX) * canvasWidth;
			height = (maxY - minY) * canvasHeight;
		}

		this.#cropTool.display({
			left,
			top,
			width,
			height,
			resetButtons: true,
		});

		this.#cropTool.getButton('record')!.style = '';
		Controller.dispatchEvent('hideui');
	}

	#finishCropPicture(): void {
		Controller.dispatchEvent('showui');
		this.#cropTool.hide();
	}

	#cropPictureCancel(): void {
		this.#finishCropPicture();
	}

	async #cropPictureToBlob(detail: CropToolSizeEvent): Promise<Blob | null> {
		this.#showHighLights(false);
		const blob = await Graphics.exportCanvasToBlob(MAIN_CANVAS, {
			top: detail.top,
			left: detail.left,
			width: detail.width,
			height: detail.height,
		});
		this.#showHighLights(true);
		return blob;
	}

	async #cropPictureToClipBoard(detail: CropToolSizeEvent): Promise<void> {
		this.#finishCropPicture();
		const blob = await this.#cropPictureToBlob(detail);
		if (blob) {
			const err = await writeBlobToClipboard(blob);
			if (err === null) {
				addNotificationI18n('#picture_copied_to_clipboard', NotificationType.Success, 3);
			}
		}
	}

	async #cropPictureToFile(detail: CropToolSizeEvent): Promise<void> {
		this.#finishCropPicture();
		const blob = await this.#cropPictureToBlob(detail);
		if (blob) {
			saveFile(new File([blob], PICTURE_NAME));
		}
	}

	async #cropPictureToVideoStart(detail: CropToolSizeEvent): Promise<void> {
		this.#cropTool.disableInput();
		this.#cropTool.hideAllButtons();
		this.#cropTool.displayButton('record');
		this.#cropTool.getButton('record')!.style = 'color: red;animation: recording 1s infinite;';
		this.#stopVideo = await Graphics.exportCanvasToVideo(MAIN_CANVAS, {
			top: detail.top,
			left: detail.left,
			width: detail.width,
			height: detail.height,
			bitsPerSecond: 5000000,
		});
	}

	async #cropPictureToVideoStop(): Promise<void> {
		this.#finishCropPicture();
		this.#stopVideo?.(RECORDER_DEFAULT_FILENAME);
	}

	async #cropPictureToolbar(detail: CropToolToolbarEvent): Promise<void> {
		switch (detail.name) {
			case 'save':
				await this.#cropPictureToFile(detail);
				break;
			case 'copy':
				await this.#cropPictureToClipBoard(detail);
				break;
			case 'record':
				if (this.#recordingCrop) {
					await this.#cropPictureToVideoStop();
				} else {
					await this.#cropPictureToVideoStart(detail);
				}
				this.#recordingCrop = !this.#recordingCrop;
				break;
			case 'cancel':
				this.#cropPictureCancel();
				break;
		}
	}

	async #copyPicture(top?: number, left?: number, width?: number, height?: number): Promise<void> {
		//const value = this.#getPictureSize();
		this.#showHighLights(false);
		const blob = await Graphics.exportCanvasToBlob(MAIN_CANVAS, {
			top,
			left,
			width,
			height,
		});
		if (blob) {
			const err = await writeBlobToClipboard(blob);
			if (err === null) {
				addNotificationI18n('#picture_copied_to_clipboard', NotificationType.Success, 3);
			}
		}
		this.#showHighLights(true);
	}

	#showHighLights(show: boolean): void {
		show = show && OptionsManager.getItem('app.characters.highlightselected') as boolean;
		if (show) {
			//Graphics.setIncludeCode('showHighLights', '#define RENDER_HIGHLIGHT');
			Graphics.setDefine('RENDER_HIGHLIGHT');
		} else {
			//Graphics.setIncludeCode('showHighLights', '#undef RENDER_HIGHLIGHT');
			Graphics.removeDefine('RENDER_HIGHLIGHT');
		}
	}

	#useLayout(layout: string): void {
		if (this.#mainCanvas) {
			this.#mainCanvas.useLayout = layout;
		}
	}
}
