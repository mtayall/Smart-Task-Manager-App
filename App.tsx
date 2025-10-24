
import React, { useState, useEffect, useCallback } from 'react';
import type { Task } from './types';
import { PlusIcon, ChartBarIcon, SparklesIcon, TrashIcon, EditIcon, CheckIcon } from './components/icons';
import { ImageEditor } from './components/ImageEditor';
import { getSmartSuggestion, analyzeProject } from './services/geminiService';
import { Chatbot } from './components/Chatbot';

// Helper function to convert markdown to basic HTML
const markdownToHtml = (text: string) => {
    return text
        .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>') // Bold
        .replace(/\n/g, '<br />'); // Newlines
};

const TaskItem: React.FC<{ task: Task; onToggle: (id: string) => void; onDelete: (id: string) => void; onSelect: (task: Task | null) => void }> = React.memo(({ task, onToggle, onDelete, onSelect }) => (
    <div className={`p-4 rounded-lg flex items-center gap-4 transition-colors duration-300 ${task.completed ? 'bg-green-900/50' : 'bg-gray-800 hover:bg-gray-700'}`}>
        <button onClick={() => onToggle(task.id)} className={`w-8 h-8 flex-shrink-0 rounded-full border-2 flex items-center justify-center transition-all ${task.completed ? 'bg-green-500 border-green-400' : 'border-gray-500 hover:border-green-500'}`}>
            {task.completed && <CheckIcon className="w-5 h-5 text-white" />}
        </button>
        <div className="flex-1 min-w-0" onClick={() => onSelect(task)}>
            <p className={`font-bold text-white truncate ${task.completed ? 'line-through text-gray-400' : ''}`}>{task.title}</p>
            <p className={`text-sm text-gray-400 truncate ${task.completed ? 'line-through' : ''}`}>{task.description}</p>
        </div>
        <div className="flex items-center gap-2">
            <button onClick={() => onSelect(task)} className="text-gray-400 hover:text-blue-400 p-2 rounded-full transition-colors"><EditIcon className="w-5 h-5" /></button>
            <button onClick={() => onDelete(task.id)} className="text-gray-400 hover:text-red-400 p-2 rounded-full transition-colors"><TrashIcon className="w-5 h-5" /></button>
        </div>
    </div>
));

const App: React.FC = () => {
    const [tasks, setTasks] = useState<Task[]>(() => {
        const savedTasks = localStorage.getItem('tasks');
        return savedTasks ? JSON.parse(savedTasks) : [];
    });
    
    const [selectedTask, setSelectedTask] = useState<Task | null>(null);
    const [newTaskTitle, setNewTaskTitle] = useState('');
    const [newTaskDesc, setNewTaskDesc] = useState('');
    const [suggestion, setSuggestion] = useState('');
    const [isSuggestionLoading, setIsSuggestionLoading] = useState(false);
    const [analysisResult, setAnalysisResult] = useState('');
    const [isAnalysisLoading, setIsAnalysisLoading] = useState(false);

    useEffect(() => {
        localStorage.setItem('tasks', JSON.stringify(tasks));
    }, [tasks]);

    useEffect(() => {
        if (newTaskTitle.length > 5 && !isSuggestionLoading) {
            const handler = setTimeout(async () => {
                setIsSuggestionLoading(true);
                const result = await getSmartSuggestion(newTaskTitle);
                setSuggestion(result);
                setIsSuggestionLoading(false);
            }, 1000);
            return () => clearTimeout(handler);
        } else {
            setSuggestion('');
        }
    }, [newTaskTitle, isSuggestionLoading]);

    const handleAddTask = () => {
        if (!newTaskTitle.trim()) return;
        const newTask: Task = {
            id: Date.now().toString(),
            title: newTaskTitle,
            description: newTaskDesc,
            completed: false,
            createdAt: Date.now()
        };
        setTasks(prev => [newTask, ...prev]);
        setNewTaskTitle('');
        setNewTaskDesc('');
        setSuggestion('');
    };

    const handleToggleTask = (id: string) => {
        setTasks(prev => prev.map(task => task.id === id ? { ...task, completed: !task.completed } : task));
    };

    const handleDeleteTask = (id: string) => {
        setTasks(prev => prev.filter(task => task.id !== id));
        if (selectedTask?.id === id) {
            setSelectedTask(null);
        }
    };
    
    const handleUpdateTask = useCallback((updatedTask: Task) => {
        setTasks(tasks.map(t => t.id === updatedTask.id ? updatedTask : t));
        setSelectedTask(updatedTask);
    }, [tasks]);
    
    const handleAnalyzeProject = async () => {
        setIsAnalysisLoading(true);
        setAnalysisResult('');
        const result = await analyzeProject(tasks);
        setAnalysisResult(result);
        setIsAnalysisLoading(false);
    };

    return (
        <div className="bg-gray-900 min-h-screen text-white font-sans">
            <div className="container mx-auto p-4 md:p-6 lg:p-8">
                <header className="text-center my-8">
                    <h1 className="text-4xl md:text-5xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-emerald-400">
                        إدارة المهام الذكية
                    </h1>
                    <p className="text-gray-400 mt-2">نظّم مهامك بقوة Gemini</p>
                </header>
                
                <main className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    <div className="lg:col-span-2 space-y-6">
                        {/* Add Task Form */}
                        <div className="bg-gray-800 p-6 rounded-xl shadow-lg">
                            <h2 className="text-2xl font-bold mb-4 flex items-center gap-2"><PlusIcon /> إضافة مهمة جديدة</h2>
                            <div className="space-y-4">
                                <input
                                    type="text"
                                    placeholder="عنوان المهمة"
                                    value={newTaskTitle}
                                    onChange={(e) => setNewTaskTitle(e.target.value)}
                                    className="w-full bg-gray-700 text-white rounded-md border-gray-600 focus:ring-blue-500 focus:border-blue-500 p-3"
                                />
                                <textarea
                                    placeholder="وصف المهمة (اختياري)"
                                    value={newTaskDesc}
                                    onChange={(e) => setNewTaskDesc(e.target.value)}
                                    className="w-full bg-gray-700 text-white rounded-md border-gray-600 focus:ring-blue-500 focus:border-blue-500 p-3"
                                    rows={3}
                                ></textarea>
                                {isSuggestionLoading && <p className="text-sm text-blue-400">جاري التفكير في اقتراح...</p>}
                                {suggestion && !isSuggestionLoading && (
                                    <div className="bg-gray-700/50 p-3 rounded-md border border-dashed border-blue-500">
                                        <p className="text-sm text-blue-300 flex items-center gap-2"><SparklesIcon className="w-4 h-4" /> اقتراح ذكي:</p>
                                        <p className="text-white mt-1">{suggestion}</p>
                                        <button onClick={() => {setNewTaskDesc(suggestion); setSuggestion('');}} className="text-xs bg-blue-600 hover:bg-blue-700 px-3 py-1 rounded-full mt-2">استخدام هذا الوصف</button>
                                    </div>
                                )}
                                <button
                                    onClick={handleAddTask}
                                    className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-4 rounded-lg transition-colors"
                                >
                                    إضافة المهمة
                                </button>
                            </div>
                        </div>

                        {/* Task List */}
                        <div className="bg-gray-800 p-6 rounded-xl shadow-lg">
                             <div className="flex justify-between items-center mb-4">
                                <h2 className="text-2xl font-bold">قائمة المهام</h2>
                                <button onClick={handleAnalyzeProject} disabled={isAnalysisLoading || tasks.length === 0} className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 disabled:bg-gray-600 text-white font-semibold py-2 px-4 rounded-lg transition-colors text-sm">
                                    {isAnalysisLoading ? <div className="w-4 h-4 border-2 border-t-transparent border-white rounded-full animate-spin"></div> : <ChartBarIcon className="w-5 h-5" />}
                                    <span>تحليل المشروع</span>
                                </button>
                             </div>
                             
                             {isAnalysisLoading && <p className="text-center text-emerald-300 mb-4">جاري تحليل المشروع...</p>}
                             {analysisResult && (
                                <div className="bg-gray-700/50 p-4 mb-4 rounded-lg border border-emerald-500 prose prose-invert max-w-none">
                                    <h3 className="text-lg font-bold text-emerald-300">تقرير المشروع</h3>
                                    <div className="text-gray-300" dangerouslySetInnerHTML={{ __html: markdownToHtml(analysisResult) }}></div>
                                </div>
                             )}

                            <div className="space-y-4 max-h-[50vh] overflow-y-auto pr-2">
                                {tasks.length > 0 ? tasks.map(task => (
                                    <TaskItem key={task.id} task={task} onToggle={handleToggleTask} onDelete={handleDeleteTask} onSelect={setSelectedTask} />
                                )) : <p className="text-center text-gray-500 py-8">لا توجد مهام حتى الآن. أضف مهمة جديدة للبدء!</p>}
                            </div>
                        </div>
                    </div>

                    <div className="lg:col-span-1">
                       {selectedTask ? (
                         <div className="bg-gray-800 p-6 rounded-xl shadow-lg sticky top-8">
                            <h2 className="text-2xl font-bold mb-4 text-blue-300 truncate">{selectedTask.title}</h2>
                            <textarea
                                value={selectedTask.description}
                                onChange={(e) => handleUpdateTask({...selectedTask, description: e.target.value})}
                                className="w-full bg-gray-700 text-white rounded-md border-gray-600 focus:ring-blue-500 focus:border-blue-500 p-3 mb-4"
                                rows={5}
                            />
                            <ImageEditor
                                key={selectedTask.id}
                                initialImage={selectedTask.image}
                                onImageUpdate={(image) => handleUpdateTask({...selectedTask, image})}
                            />
                             <button onClick={() => setSelectedTask(null)} className="mt-4 w-full text-center text-gray-400 hover:text-white">
                                إغلاق التفاصيل
                            </button>
                         </div>
                       ) : (
                         <div className="bg-gray-800 p-6 rounded-xl shadow-lg sticky top-8 text-center text-gray-500">
                            <EditIcon className="w-16 h-16 mx-auto mb-4 text-gray-600" />
                            <h3 className="text-xl font-bold text-gray-400">تفاصيل المهمة</h3>
                            <p>اختر مهمة من القائمة لعرض تفاصيلها وتعديلها هنا.</p>
                         </div>
                       )}
                    </div>
                </main>

                <Chatbot />

                <footer className="text-center py-8 mt-8 border-t border-gray-700">
                    <p className="text-gray-500"></p>
                </footer>
            </div>
        </div>
    );
};

export default App;
