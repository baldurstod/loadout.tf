import { Repository } from 'harmony-3d';
import { CameraType, KillstreakColor, Tf2Class, Tf2Effect, Tf2EffectTemplate, Tf2Item, Tf2ItemTemplate } from 'loadout';
import { BackgroundType, Panel } from './enums';

export type ControllerEvent =
	'showcompetitivestage'
	| 'changemap'
	| 'initmaplist'
	| 'togglevideo'
	| 'setbackgroundtype'
	| 'showbadge'
	| 'importfiles'
	| 'togglepanel'
	| 'shareloadout'
	| 'savepicture'
	| 'croppicture'
	| 'copypicture'
	| 'exportsfm'
	| 'exportfbx'
	| 'export3d'
	| 'showbugnotification'
	| 'showaboutnotification'
	| 'toggleoptionsmanager'
	| 'setanimspeed'
	| 'patreonclick'
	| 'selectcharacter'
	| 'selectcamera'
	| 'resetcamera'
	| 'itemclicked'
	| 'effectclicked'
	| 'killstreakclicked'
	| 'taunteffectclicked'
	| 'setdecapitationlevel'
	| 'effectadded'
	| 'effectremoved'
	| 'removeeffect'
	| 'paintclick'
	| 'sheenclick'
	| 'weaponeffectclick'
	| 'warpaintclick'
	| 'initwarpaints'
	| 'warpaintsloaded'
	| 'uselayout'
	| 'selectwarpaints'
	| 'repositoryadded'
	| 'setproductfilter'
	| 'deletecache'
	| 'settitlemodified'
	| 'sceneexplorervisible'
	| 'showui'
	| 'hideui'
	;

export type SetBackgroundType = {
	type: BackgroundType;
	param?: string | FileList | null;
}

export type ShowBadge = {
	tier: number;
	level: number;
}

export enum ItemFilterAttribute {
	Name,
	Selected,
	Workshop,
	SfmWorkshop,
	SfmUniverse,
	SfmModel,
	HideConflict,
	TournamentMedals,
	ShowMultiClass,
	ShowOneClass,
	ShowAllClass,
	DoNotFilterPerClass,
	Paintable,
	Warpaintable,
	Halloween,
	DisplayMedals,
	DisplayWeapons,
	DisplayCosmetics,
	DisplayTaunts,
	Collection,
}

export type SetItemFilter = {
	attribute: ItemFilterAttribute;
	/*'name' | 'selected' | 'workshop' | 'hideConflict' | 'tournamentMedals' | 'showMultiClass' | 'showOneClass' | 'showAllClass' | 'doNotFilterPerClass'
	| 'pinned' | 'paintable' | 'warpaintable' | 'halloween' | 'displayMedals' | 'displayWeapons' | 'displayCosmetics' | 'displayTaunts' | 'collection';*/
	value: string | boolean | undefined;
}

export type ItemPinned = {
	item: Tf2ItemTemplate;
	pinned: boolean;
}

export type KillstreakClicked = {
	effect: Tf2EffectTemplate | null;
	color: KillstreakColor;
}

export enum ProductFilterAttribute {
	Name,
}

// Same as CustomEventInit with required detail
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export interface ControllerEventInit<T = any> extends EventInit {
	detail: T;
}

export class Controller {
	static readonly #eventTarget = new EventTarget();

	static addEventListener(type: 'showcompetitivestage', callback: (evt: CustomEvent<boolean>) => void, options?: AddEventListenerOptions | boolean): void;
	static addEventListener(type: 'changemap', callback: (evt: CustomEvent<string>) => void, options?: AddEventListenerOptions | boolean): void;
	static addEventListener(type: 'initmaplist', callback: (evt: CustomEvent<void>) => void, options?: AddEventListenerOptions | boolean): void;
	static addEventListener(type: 'togglevideo', callback: (evt: CustomEvent<boolean>) => void, options?: AddEventListenerOptions | boolean): void;
	static addEventListener(type: 'setbackgroundtype', callback: (evt: CustomEvent<SetBackgroundType>) => void, options?: AddEventListenerOptions | boolean): void;
	static addEventListener(type: 'showbadge', callback: (evt: CustomEvent<ShowBadge>) => void, options?: AddEventListenerOptions | boolean): void;
	static addEventListener(type: 'importfiles', callback: (evt: CustomEvent<File[]>) => void, options?: AddEventListenerOptions | boolean): void;
	static addEventListener(type: 'togglepanel', callback: (evt: CustomEvent<Panel>) => void, options?: AddEventListenerOptions | boolean): void;
	static addEventListener(type: 'shareloadout', callback: (evt: CustomEvent<void>) => void, options?: AddEventListenerOptions | boolean): void;
	static addEventListener(type: 'savepicture', callback: (evt: CustomEvent<void>) => void, options?: AddEventListenerOptions | boolean): void;
	static addEventListener(type: 'croppicture', callback: (evt: CustomEvent<void>) => void, options?: AddEventListenerOptions | boolean): void;
	static addEventListener(type: 'copypicture', callback: (evt: CustomEvent<void>) => void, options?: AddEventListenerOptions | boolean): void;
	static addEventListener(type: 'exportsfm', callback: (evt: CustomEvent<void>) => void, options?: AddEventListenerOptions | boolean): void;
	static addEventListener(type: 'exportfbx', callback: (evt: CustomEvent<void>) => void, options?: AddEventListenerOptions | boolean): void;
	static addEventListener(type: 'export3d', callback: (evt: CustomEvent<boolean>) => void, options?: AddEventListenerOptions | boolean): void;
	static addEventListener(type: 'showbugnotification', callback: (evt: CustomEvent<void>) => void, options?: AddEventListenerOptions | boolean): void;
	static addEventListener(type: 'showaboutnotification', callback: (evt: CustomEvent<void>) => void, options?: AddEventListenerOptions | boolean): void;
	static addEventListener(type: 'toggleoptionsmanager', callback: (evt: CustomEvent<void>) => void, options?: AddEventListenerOptions | boolean): void;
	static addEventListener(type: 'patreonclick', callback: (evt: CustomEvent<void>) => void, options?: AddEventListenerOptions | boolean): void;
	static addEventListener(type: 'resetcamera', callback: (evt: CustomEvent<void>) => void, options?: AddEventListenerOptions | boolean): void;
	static addEventListener(type: 'initwarpaints', callback: (evt: CustomEvent<void>) => void, options?: AddEventListenerOptions | boolean): void;
	static addEventListener(type: 'warpaintsloaded', callback: (evt: CustomEvent<void>) => void, options?: AddEventListenerOptions | boolean): void;
	static addEventListener(type: 'deletecache', callback: (evt: CustomEvent<void>) => void, options?: AddEventListenerOptions | boolean): void;
	static addEventListener(type: 'showui', callback: (evt: CustomEvent<void>) => void, options?: AddEventListenerOptions | boolean): void;
	static addEventListener(type: 'hideui', callback: (evt: CustomEvent<void>) => void, options?: AddEventListenerOptions | boolean): void;
	static addEventListener(type: 'setanimspeed', callback: (evt: CustomEvent<number>) => void, options?: AddEventListenerOptions | boolean): void;
	static addEventListener(type: 'selectcharacter', callback: (evt: CustomEvent<Tf2Class>) => void, options?: AddEventListenerOptions | boolean): void;
	static addEventListener(type: 'selectcamera', callback: (evt: CustomEvent<CameraType>) => void, options?: AddEventListenerOptions | boolean): void;
	static addEventListener(type: 'itemclicked', callback: (evt: CustomEvent<Tf2ItemTemplate>) => void, options?: AddEventListenerOptions | boolean): void;
	static addEventListener(type: 'effectclicked', callback: (evt: CustomEvent<Tf2EffectTemplate>) => void, options?: AddEventListenerOptions | boolean): void;
	static addEventListener(type: 'killstreakclicked', callback: (evt: CustomEvent<KillstreakClicked>) => void, options?: AddEventListenerOptions | boolean): void;
	static addEventListener(type: 'taunteffectclicked', callback: (evt: CustomEvent<Tf2EffectTemplate | null>) => void, options?: AddEventListenerOptions | boolean): void;
	static addEventListener(type: 'setdecapitationlevel', callback: (evt: CustomEvent<number>) => void, options?: AddEventListenerOptions | boolean): void;
	static addEventListener(type: 'effectadded', callback: (evt: CustomEvent<Tf2Effect>) => void, options?: AddEventListenerOptions | boolean): void;
	static addEventListener(type: 'effectremoved', callback: (evt: CustomEvent<Tf2Effect>) => void, options?: AddEventListenerOptions | boolean): void;
	static addEventListener(type: 'removeeffect', callback: (evt: CustomEvent<Tf2Effect>) => void, options?: AddEventListenerOptions | boolean): void;
	static addEventListener(type: 'paintclick', callback: (evt: CustomEvent<Tf2ItemTemplate>) => void, options?: AddEventListenerOptions | boolean): void;
	static addEventListener(type: 'sheenclick', callback: (evt: CustomEvent<Tf2ItemTemplate>) => void, options?: AddEventListenerOptions | boolean): void;
	static addEventListener(type: 'weaponeffectclick', callback: (evt: CustomEvent<Tf2ItemTemplate>) => void, options?: AddEventListenerOptions | boolean): void;
	static addEventListener(type: 'warpaintclick', callback: (evt: CustomEvent<Tf2ItemTemplate>) => void, options?: AddEventListenerOptions | boolean): void;
	static addEventListener(type: 'uselayout', callback: (evt: CustomEvent<string>) => void, options?: AddEventListenerOptions | boolean): void;
	static addEventListener(type: 'selectwarpaints', callback: (evt: CustomEvent<Tf2Item>) => void, options?: AddEventListenerOptions | boolean): void;
	static addEventListener(type: 'repositoryadded', callback: (evt: CustomEvent<Repository>) => void, options?: AddEventListenerOptions | boolean): void;
	static addEventListener(type: 'settitlemodified', callback: (evt: CustomEvent<boolean>) => void, options?: AddEventListenerOptions | boolean): void;
	static addEventListener(type: 'sceneexplorervisible', callback: (evt: CustomEvent<boolean>) => void, options?: AddEventListenerOptions | boolean): void;
	static addEventListener(type: ControllerEvent, callback: (evt: CustomEvent) => void, options?: AddEventListenerOptions | boolean): void {
		this.#eventTarget.addEventListener(type, callback as (evt: Event) => void, options);
	}

	static dispatchEvent(type: 'showcompetitivestage', options: ControllerEventInit<boolean>): boolean;
	static dispatchEvent(type: 'changemap', options: ControllerEventInit<string>): boolean;
	static dispatchEvent(type: 'initmaplist', options?: EventInit): boolean;
	static dispatchEvent(type: 'togglevideo', options: ControllerEventInit<boolean>): boolean;
	static dispatchEvent(type: 'setbackgroundtype', options: ControllerEventInit<SetBackgroundType>): boolean;
	static dispatchEvent(type: 'showbadge', options: ControllerEventInit<ShowBadge>): boolean;
	static dispatchEvent(type: 'importfiles', options: ControllerEventInit<File[]>): boolean;
	static dispatchEvent(type: 'togglepanel', options: ControllerEventInit<Panel>): boolean;
	static dispatchEvent(type: 'shareloadout', options?: EventInit): boolean;
	static dispatchEvent(type: 'savepicture', options?: EventInit): boolean;
	static dispatchEvent(type: 'croppicture', options?: EventInit): boolean;
	static dispatchEvent(type: 'copypicture', options?: EventInit): boolean;
	static dispatchEvent(type: 'exportsfm', options?: EventInit): boolean;
	static dispatchEvent(type: 'exportfbx', options?: EventInit): boolean;
	static dispatchEvent(type: 'export3d', options: ControllerEventInit<boolean>): boolean;
	static dispatchEvent(type: 'showbugnotification', options?: EventInit): boolean;
	static dispatchEvent(type: 'showaboutnotification', options?: EventInit): boolean;
	static dispatchEvent(type: 'toggleoptionsmanager', options?: EventInit): boolean;
	static dispatchEvent(type: 'patreonclick', options?: EventInit): boolean;
	static dispatchEvent(type: 'resetcamera', options?: EventInit): boolean;
	static dispatchEvent(type: 'initwarpaints', options?: EventInit): boolean;
	static dispatchEvent(type: 'warpaintsloaded', options?: EventInit): boolean;
	static dispatchEvent(type: 'deletecache', options?: EventInit): boolean;
	static dispatchEvent(type: 'showui', options?: EventInit): boolean;
	static dispatchEvent(type: 'hideui', options?: EventInit): boolean;
	static dispatchEvent(type: 'setanimspeed', options: ControllerEventInit<number>): boolean;
	static dispatchEvent(type: 'selectcharacter', options: ControllerEventInit<Tf2Class>): boolean;
	static dispatchEvent(type: 'selectcamera', options: ControllerEventInit<CameraType>): boolean;
	static dispatchEvent(type: 'itemclicked', options: ControllerEventInit<Tf2ItemTemplate>): boolean;
	static dispatchEvent(type: 'effectclicked', options: ControllerEventInit<Tf2EffectTemplate>): boolean;
	static dispatchEvent(type: 'killstreakclicked', options: ControllerEventInit<KillstreakClicked>): boolean;
	static dispatchEvent(type: 'taunteffectclicked', options: ControllerEventInit<Tf2EffectTemplate | null>): boolean;
	static dispatchEvent(type: 'setdecapitationlevel', options: ControllerEventInit<number>): boolean;
	static dispatchEvent(type: 'effectadded', options: ControllerEventInit<Tf2Effect>): boolean;
	static dispatchEvent(type: 'effectremoved', options: ControllerEventInit<Tf2Effect>): boolean;
	static dispatchEvent(type: 'removeeffect', options: ControllerEventInit<Tf2Effect>): boolean;
	static dispatchEvent(type: 'paintclick', options: ControllerEventInit<Tf2ItemTemplate>): boolean;
	static dispatchEvent(type: 'sheenclick', options: ControllerEventInit<Tf2ItemTemplate>): boolean;
	static dispatchEvent(type: 'weaponeffectclick', options: ControllerEventInit<Tf2ItemTemplate>): boolean;
	static dispatchEvent(type: 'warpaintclick', options: ControllerEventInit<Tf2ItemTemplate>): boolean;
	static dispatchEvent(type: 'uselayout', options: ControllerEventInit<string>): boolean;
	static dispatchEvent(type: 'selectwarpaints', options: ControllerEventInit<Tf2Item>): boolean;
	static dispatchEvent(type: 'repositoryadded', options: ControllerEventInit<Repository>): boolean;
	static dispatchEvent(type: 'settitlemodified', options: ControllerEventInit<boolean>): boolean;
	static dispatchEvent(type: 'sceneexplorervisible', options: ControllerEventInit<boolean>): boolean;
	static dispatchEvent<T>(type: ControllerEvent, options?: CustomEventInit<T>): boolean {
		return this.#eventTarget.dispatchEvent(new CustomEvent<T>(type, options));
	}

	static removeEventListener(type: ControllerEvent, callback: EventListenerOrEventListenerObject | null, options?: EventListenerOptions | boolean): void {
		this.#eventTarget.removeEventListener(type, callback, options);
	}
}
