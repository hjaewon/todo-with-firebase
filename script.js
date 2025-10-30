(function () {
	// Firebase 연결 설정 및 초기화 (CDN 동적 로드)
	const firebaseConfig = {
		apiKey: "AIzaSyAuFKot44K0BfulW4ojPxkIJYOlDniR7oY",
		authDomain: "todo-backend-hjw.firebaseapp.com",
		projectId: "todo-backend-hjw",
		storageBucket: "todo-backend-hjw.firebasestorage.app",
		messagingSenderId: "883642337469",
		appId: "1:883642337469:web:08eaedb66d9604ba538fd4",
		measurementId: "G-T4VFWEZW2R",
		databaseURL: "https://todo-backend-hjw-default-rtdb.firebaseio.com",
	};

	async function initFirebase() {
		try {
			const { initializeApp } = await import(
				"https://www.gstatic.com/firebasejs/12.5.0/firebase-app.js"
			);
			const analyticsModule = await import(
				"https://www.gstatic.com/firebasejs/12.5.0/firebase-analytics.js"
			);
			const databaseModule = await import(
				"https://www.gstatic.com/firebasejs/12.5.0/firebase-database.js"
			);
			const app = initializeApp(firebaseConfig);
			// 일부 환경(로컬 파일 등)에서는 Analytics 가 동작하지 않을 수 있음
			if (analyticsModule && typeof analyticsModule.getAnalytics === 'function') {
				try { analyticsModule.getAnalytics(app); } catch (_) {}
			}
			// RTDB 초기화 및 실시간 구독
			const { getDatabase, ref, onValue } = databaseModule;
			db = getDatabase(app);
			todosRef = ref(db, 'todos');
			unsubscribeTodos = onValue(todosRef, (snapshot) => {
				const data = snapshot.val() || {};
				const items = Object.entries(data).map(([id, value]) => ({ id, ...value }))
					.sort((a, b) => b.createdAt - a.createdAt);
				render(items);
			});

			// 전역에서 접근이 필요하면 window에 노출
			window.firebaseApp = app;
			window.firebaseDb = db;
			window.firebaseTodosRef = todosRef;
			console.info('Firebase initialized (RTDB ready)');
		} catch (e) {
			console.warn('Failed to initialize Firebase:', e);
		}
	}

let db;
let todosRef;
let unsubscribeTodos;

	/** @type {HTMLFormElement} */
	const form = document.getElementById('todo-form');
	/** @type {HTMLInputElement} */
	const input = document.getElementById('todo-input');
	/** @type {HTMLUListElement} */
	const list = document.getElementById('todo-list');

	/** @typedef {{ id: string, text: string, createdAt: number }} TodoItem */

// RTDB CRUD helpers
async function addTodo(text) {
    const { push, set } = await import("https://www.gstatic.com/firebasejs/12.5.0/firebase-database.js");
    const keyRef = push(todosRef);
    await set(keyRef, { text: text.trim(), createdAt: Date.now() });
}

async function updateTodo(id, newText) {
    const { ref, update } = await import("https://www.gstatic.com/firebasejs/12.5.0/firebase-database.js");
    await update(ref(db, `todos/${id}`), { text: newText.trim() });
}

async function deleteTodo(id) {
    const { ref, remove } = await import("https://www.gstatic.com/firebasejs/12.5.0/firebase-database.js");
    await remove(ref(db, `todos/${id}`));
}

	/** @param {TodoItem[]} items */
	function render(items) {
		list.innerHTML = '';
		if (items.length === 0) {
			const empty = document.createElement('li');
			empty.className = 'empty';
			empty.textContent = '할일이 없습니다. 새로운 할일을 추가해보세요!';
			list.appendChild(empty);
			return;
		}

		for (const item of items) {
			list.appendChild(renderItem(item));
		}
	}

	/** @param {TodoItem} item */
	function renderItem(item) {
		const li = document.createElement('li');
		li.className = 'todo-item';
		li.dataset.id = item.id;

		const textEl = document.createElement('p');
		textEl.className = 'todo-item__text';
		textEl.textContent = item.text;

		const actions = document.createElement('div');
		actions.className = 'todo-item__actions';

		const editBtn = document.createElement('button');
		editBtn.type = 'button';
		editBtn.className = 'btn btn--primary';
		editBtn.textContent = '수정';
		editBtn.setAttribute('data-action', 'edit');

		const deleteBtn = document.createElement('button');
		deleteBtn.type = 'button';
		deleteBtn.className = 'btn btn--danger';
		deleteBtn.textContent = '삭제';
		deleteBtn.setAttribute('data-action', 'delete');

		actions.appendChild(editBtn);
		actions.appendChild(deleteBtn);

		li.appendChild(textEl);
		li.appendChild(actions);

		return li;
	}

	function enterEditMode(li) {
		if (li.classList.contains('editing')) return;
		li.classList.add('editing');

		const currentText = li.querySelector('.todo-item__text');
		const actions = li.querySelector('.todo-item__actions');
		if (!currentText || !actions) return;

		const inputEl = document.createElement('input');
		inputEl.type = 'text';
		inputEl.className = 'todo-item__edit-input';
		inputEl.value = currentText.textContent || '';
		inputEl.setAttribute('aria-label', '할일 수정 입력');

		const saveBtn = document.createElement('button');
		saveBtn.type = 'button';
		saveBtn.className = 'btn btn--primary';
		saveBtn.textContent = '저장';
		saveBtn.setAttribute('data-action', 'save');

		const cancelBtn = document.createElement('button');
		cancelBtn.type = 'button';
		cancelBtn.className = 'btn';
		cancelBtn.textContent = '취소';
		cancelBtn.setAttribute('data-action', 'cancel');

		li.replaceChild(inputEl, currentText);
		actions.innerHTML = '';
		actions.appendChild(saveBtn);
		actions.appendChild(cancelBtn);

		inputEl.focus();
		inputEl.setSelectionRange(inputEl.value.length, inputEl.value.length);
	}

	function exitEditMode(li, originalText) {
		li.classList.remove('editing');

		const inputEl = li.querySelector('.todo-item__edit-input');
		const actions = li.querySelector('.todo-item__actions');
		if (!inputEl || !actions) return;

		const textEl = document.createElement('p');
		textEl.className = 'todo-item__text';
		textEl.textContent = originalText;

		li.replaceChild(textEl, inputEl);
		actions.innerHTML = '';

		const editBtn = document.createElement('button');
		editBtn.type = 'button';
		editBtn.className = 'btn btn--primary';
		editBtn.textContent = '수정';
		editBtn.setAttribute('data-action', 'edit');

		const deleteBtn = document.createElement('button');
		deleteBtn.type = 'button';
		deleteBtn.className = 'btn btn--danger';
		deleteBtn.textContent = '삭제';
		deleteBtn.setAttribute('data-action', 'delete');

		actions.appendChild(editBtn);
		actions.appendChild(deleteBtn);
	}

async function handleAdd(event) {
		event.preventDefault();
		const text = input.value.trim();
		if (!text) {
			input.focus();
			return;
		}
	try {
		await addTodo(text);
	} catch (e) {
		console.error('Failed to add todo:', e);
	}
		input.value = '';
		input.focus();
	}

	function handleListClick(event) {
		const target = /** @type {HTMLElement} */(event.target);
		if (!(target instanceof HTMLElement)) return;

		const action = target.getAttribute('data-action');
		if (!action) return;

		const li = target.closest('.todo-item');
		if (!li || !li.dataset.id) return;

	const id = li.dataset.id;

		if (action === 'edit') {
			enterEditMode(li);
			return;
		}

		if (action === 'delete') {
		(async () => {
			try { await deleteTodo(id); } catch (e) { console.error('Failed to delete todo:', e); }
		})();
			return;
		}

		if (action === 'save') {
			const inputEl = li.querySelector('.todo-item__edit-input');
			if (!inputEl) return;
			const newText = inputEl.value.trim();
			if (!newText) {
				// 빈 문자열이면 편집 취소
				const backup = li.getAttribute('data-text') || '';
				exitEditMode(li, backup);
				return;
			}
			(async () => {
				try { await updateTodo(id, newText); } catch (e) { console.error('Failed to update todo:', e); }
			})();
			return;
		}

		if (action === 'cancel') {
			const backup = li.getAttribute('data-text') || '';
			exitEditMode(li, backup);
			return;
		}
	}

	function handleListKeydown(event) {
		const target = /** @type {HTMLElement} */(event.target);
		if (!(target instanceof HTMLInputElement)) return;
		if (!target.classList.contains('todo-item__edit-input')) return;

		const li = target.closest('.todo-item');
		if (!li || !li.dataset.id) return;

		if (event.key === 'Enter') {
			event.preventDefault();
			const saveBtn = li.querySelector('[data-action="save"]');
			if (saveBtn instanceof HTMLElement) saveBtn.click();
		}
		if (event.key === 'Escape') {
			event.preventDefault();
			const cancelBtn = li.querySelector('[data-action="cancel"]');
			if (cancelBtn instanceof HTMLElement) cancelBtn.click();
		}
	}

	function init() {
		// Firebase 초기화 시작(비동기, 앱 기능과 독립적으로 동작)
		initFirebase();

		form.addEventListener('submit', handleAdd);
		list.addEventListener('click', handleListClick);
		list.addEventListener('keydown', handleListKeydown);
	// 초기 로딩 상태 표시
	list.innerHTML = '';
	const empty = document.createElement('li');
	empty.className = 'empty';
	empty.textContent = '로딩 중...';
	list.appendChild(empty);
	}

	document.addEventListener('DOMContentLoaded', init);
})();


