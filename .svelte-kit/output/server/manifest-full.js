export const manifest = (() => {
function __memo(fn) {
	let value;
	return () => value ??= (value = fn());
}

return {
	appDir: "_app",
	appPath: "_app",
	assets: new Set([]),
	mimeTypes: {},
	_: {
		client: {start:"_app/immutable/entry/start.BJ8blnzX.js",app:"_app/immutable/entry/app.DAMJ52iO.js",imports:["_app/immutable/entry/start.BJ8blnzX.js","_app/immutable/chunks/AhEi8Wwv.js","_app/immutable/chunks/CFjiEKtL.js","_app/immutable/chunks/Cs_9SuZm.js","_app/immutable/entry/app.DAMJ52iO.js","_app/immutable/chunks/CFjiEKtL.js","_app/immutable/chunks/BRrhgluH.js","_app/immutable/chunks/IBXztwCa.js","_app/immutable/chunks/QK0lzpGG.js","_app/immutable/chunks/Cs_9SuZm.js","_app/immutable/chunks/CiFDHg0C.js","_app/immutable/chunks/CElOzK80.js"],stylesheets:[],fonts:[],uses_env_dynamic_public:false},
		nodes: [
			__memo(() => import('./nodes/0.js')),
			__memo(() => import('./nodes/1.js')),
			__memo(() => import('./nodes/2.js')),
			__memo(() => import('./nodes/3.js')),
			__memo(() => import('./nodes/4.js'))
		],
		remotes: {
			
		},
		routes: [
			{
				id: "/",
				pattern: /^\/$/,
				params: [],
				page: { layouts: [0,], errors: [1,], leaf: 2 },
				endpoint: null
			},
			{
				id: "/calendar",
				pattern: /^\/calendar\/?$/,
				params: [],
				page: { layouts: [0,], errors: [1,], leaf: 3 },
				endpoint: null
			},
			{
				id: "/newnote",
				pattern: /^\/newnote\/?$/,
				params: [],
				page: { layouts: [0,], errors: [1,], leaf: 4 },
				endpoint: null
			}
		],
		prerendered_routes: new Set([]),
		matchers: async () => {
			
			return {  };
		},
		server_assets: {}
	}
}
})();
