window.addEventListener('DOMContentLoaded', () => {
    // --- Global Variables ---
    let editor;

    // --- Element Constants ---
    const charCount = document.getElementById('charCount');
    const wordCount = document.getElementById('wordCount');
    const lineCount = document.getElementById('lineCount');
    const tokenCount = document.getElementById('tokenCount');
    const dropZone = document.getElementById('dropZone');
    const fileInput = document.getElementById('fileInput');
    const fontSelector = document.getElementById('fontSelector');
    const colorPicker = document.getElementById('colorPicker');
    const textColorPicker = document.getElementById('textColorPicker');
    const leftPanel = document.getElementById('leftPanel');
    const rightPanel = document.getElementById('rightPanel');
    const toggleLeftPanel = document.getElementById('toggleLeftPanel');
    const leftPanelHeaderContent = document.getElementById('leftPanelHeaderContent');
    const leftPanelContent = document.getElementById('leftPanelContent');

    // --- Editor Initialization ---
    editor = CodeMirror.fromTextArea(document.getElementById('textInput'), {
        mode: 'markdown',
        lineNumbers: true,
        theme: 'default', // Start with light theme
        lineWrapping: true
    });

    // --- Core Functions ---

    function analyzeText() {
        const text = editor.getValue();
        charCount.textContent = text.length;
        wordCount.textContent = text.trim() ? text.trim().split(/\s+/).length : 0;
        lineCount.textContent = editor.lineCount();
        tokenCount.textContent = estimateTokens(text);
    }

    function estimateTokens(text) {
        let tokenCount = 0;
        const englishLike = text.match(/[a-zA-Z0-9_.,!?;:'"(){}[\]<>-]+/g);
        if (englishLike) {
            tokenCount += englishLike.length;
        }
        const cjkChars = text.match(/[\u4e00-\u9fa5]/g);
        if (cjkChars) {
            tokenCount += Math.ceil(cjkChars.length * 1.3);
        }
        return tokenCount;
    }

    function handleFiles(files) {
        [...files].forEach(file => {
            const reader = new FileReader();
            reader.onload = (e) => {
                const currentText = editor.getValue();
                editor.setValue(currentText + (currentText ? "\n" : "") + e.target.result);
            };
            reader.readAsText(file);
        });
    }

    // --- Global Functions for onclick ---

    window.applyHighlight = function(color) {
        const selection = editor.getSelection();
        if (selection) {
            const from = editor.getCursor("start");
            const to = editor.getCursor("end");
            editor.markText(from, to, { css: "background-color: " + color });
        }
        editor.focus();
    }

    window.applyTextColor = function(color) {
        const selection = editor.getSelection();
        if (selection) {
            const from = editor.getCursor("start");
            const to = editor.getCursor("end");
            editor.markText(from, to, { css: "color: " + color });
        }
        editor.focus();
    }

    window.clearHighlight = function() {
        const selection = editor.getSelection();
        if (selection) {
            const from = editor.getCursor("start");
            const to = editor.getCursor("end");
            const marks = editor.findMarks(from, to);
            marks.forEach(mark => mark.clear());
        }
        editor.focus();
    }

    window.exportData = function(type) {
        const text = editor.getValue();
        const words = text.toLowerCase().match(/\b\w+\b/g) || [];
        const freq = {};
        words.forEach(w => freq[w] = (freq[w] || 0) + 1);

        let content;
        if (type === 'csv') {
            content = "word,count\n" + Object.entries(freq).map(e => e.join(",")).join("\n");
        } else {
            content = JSON.stringify(freq, null, 2);
        }

        const blob = new Blob([content], { type: type === 'csv' ? 'text/csv' : 'application/json' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = `word_stats.${type}`;
        a.click();
        URL.revokeObjectURL(a.href);
    }

    window.toggleTheme = function() {
        const isDarkMode = document.body.classList.toggle('bg-dark');
        document.body.classList.toggle('text-light');
        editor.setOption('theme', isDarkMode ? 'monokai' : 'default');
    }

    window.copyText = function() {
        navigator.clipboard.writeText(editor.getValue()).then(() => {
            alert("Text copied to clipboard!");
        });
    }

    window.resizeText = function(action) {
        const editorWrapper = editor.getWrapperElement();
        let size = parseInt(window.getComputedStyle(editorWrapper).fontSize);
        size += action === '+' ? 2 : -2;
        editorWrapper.style.fontSize = size + 'px';
        editor.refresh();
    }

    window.insertShape = function(shape) {
        const shapes = {
            'box': [
                '+--------+',
                '|        |',
                '+--------+'
            ].join('\n'),
            'roundedBox': [
                '╭--------╮',
                '|        |',
                '╰--------╯'
            ].join('\n'),
            'hLine': '─',
            'vLine': '│',
            'downRight': '┌',
            'downLeft': '┐',
            'upRight': '└',
            'upLeft': '┘',
            'arrowRight': '→',
            'arrowLeft': '←',
            'arrowUp': '↑',
            'arrowDown': '↓'
        };

        if (shapes[shape]) {
            editor.replaceSelection(shapes[shape]);
        }
        editor.focus();
    }
    
    window.mdAction = function(action) {
        if (action === 'undo') {
            editor.undo();
        } else if (action === 'redo') {
            editor.redo();
        }
        editor.focus();
    }

    window.wrapWithBrackets = function(type) {
        const selection = editor.getSelection();
        if (selection) {
            let open, close;
            switch (type) {
                case '()': open = '('; close = ')'; break;
                case '[]': open = '['; close = ']'; break;
                case '{}': open = '{'; close = '}'; break;
                case '<>': open = '<'; close = '>'; break;
            }
            editor.replaceSelection(open + selection + close);
        }
        editor.focus();
    }

    window.wrapForPrompt = function() {
        const currentText = editor.getValue();
        const wrappedText = "Here is an ASCII art diagram:\n```\n" + currentText + "\n```";
        editor.setValue(wrappedText);
        editor.focus();
    }

    // --- Event Listeners ---

    editor.on('change', analyzeText);

    dropZone.addEventListener('click', () => fileInput.click());
    dropZone.addEventListener('dragover', (e) => {
        e.preventDefault();
        dropZone.classList.add('dragover');
    });
    dropZone.addEventListener('dragleave', () => dropZone.classList.remove('dragover'));
    dropZone.addEventListener('drop', (e) => {
        e.preventDefault();
        dropZone.classList.remove('dragover');
        handleFiles(e.dataTransfer.files);
    });
    fileInput.addEventListener('change', (e) => handleFiles(e.target.files));

    fontSelector.addEventListener('change', (e) => {
        const editorWrapper = editor.getWrapperElement();
        editorWrapper.style.fontFamily = e.target.value;
        editor.refresh(); // Important to apply changes
    });

    colorPicker.addEventListener('input', (e) => {
        applyHighlight(e.target.value);
    });

    textColorPicker.addEventListener('input', (e) => {
        applyTextColor(e.target.value);
    });

    toggleLeftPanel.addEventListener('click', () => {
        const isHidden = leftPanelContent.style.display === 'none';

        if (isHidden) {
            // Show header and content
            leftPanelHeaderContent.style.display = 'block';
            leftPanelContent.style.display = 'block';
            leftPanel.classList.remove('col-auto', 'pe-0');
            leftPanel.classList.add('col-lg-4');
            rightPanel.classList.remove('col');
            rightPanel.classList.add('col-lg-8');
            toggleLeftPanel.innerHTML = '<i class="fa fa-chevron-left"></i>';
        } else {
            // Hide header and content
            leftPanelHeaderContent.style.display = 'none';
            leftPanelContent.style.display = 'none';
            leftPanel.classList.remove('col-lg-4');
            leftPanel.classList.add('col-auto', 'pe-0');
            rightPanel.classList.remove('col-lg-8');
            rightPanel.classList.add('col');
            toggleLeftPanel.innerHTML = '<i class="fa fa-chevron-right"></i>';
        }
        // Use a timeout to ensure the layout has updated before refreshing the editor
        setTimeout(() => editor.refresh(), 50);
    });

    // Initial analysis on load
    analyzeText();
    // Set initial size
    editor.setSize("100%", "100%");
});
