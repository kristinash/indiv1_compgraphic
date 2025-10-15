class Point {
    constructor(x, y) {
        this.x = x;
        this.y = y;
    }
    
    equals(other) {
        return Math.abs(this.x - other.x) < 1e-10 && Math.abs(this.y - other.y) < 1e-10;
    }
    
    distanceTo(other) {
        return Math.sqrt((this.x - other.x) ** 2 + (this.y - other.y) ** 2);
    }

}

class Triangle {
    constructor(p1, p2, p3) {
        this.points = [p1, p2, p3];
        this.circumcircle = this.calculateCircumcircle();
        this.edges = [
            [p1, p2],
            [p2, p3],
            [p3, p1]
        ];
    }
    
    // Вычисление описанной окружности
    calculateCircumcircle() {
        const [a, b, c] = this.points;
        
        // Проверка на коллинеарность точек
        //Формула площади треугольника через координаты:
        const area = Math.abs(
            (a.x * (b.y - c.y) + b.x * (c.y - a.y) + c.x * (a.y - b.y)) / 2
        );
        
        if (area < 1e-10) {
            const centerX = (a.x + b.x + c.x) / 3;
            const centerY = (a.y + b.y + c.y) / 3;
            const radius = Math.max(
                a.distanceTo({x: centerX, y: centerY}),
                b.distanceTo({x: centerX, y: centerY}),
                c.distanceTo({x: centerX, y: centerY})
            ) + 10;
            
            return {
                center: new Point(centerX, centerY),
                radius: radius
            };
        }
        
        const d = 2 * (a.x * (b.y - c.y) + b.x * (c.y - a.y) + c.x * (a.y - b.y));
        
        const centerX = ((a.x * a.x + a.y * a.y) * (b.y - c.y) +
                        (b.x * b.x + b.y * b.y) * (c.y - a.y) +
                        (c.x * c.x + c.y * c.y) * (a.y - b.y)) / d;
        
        const centerY = ((a.x * a.x + a.y * a.y) * (c.x - b.x) +
                        (b.x * b.x + b.y * b.y) * (a.x - c.x) +
                        (c.x * c.x + c.y * c.y) * (b.x - a.x)) / d;
        
        const radius = Math.sqrt((a.x - centerX) ** 2 + (a.y - centerY) ** 2);
        
        return {
            center: new Point(centerX, centerY),
            radius: radius
        };
    }
    
    containsPoint(point) {
        return this.points.some(p => p.equals(point));
    }
    
    containsEdge(edge) {
        for (const triangleEdge of this.edges) {
            if ((triangleEdge[0].equals(edge[0]) && triangleEdge[1].equals(edge[1])) ||
                (triangleEdge[0].equals(edge[1]) && triangleEdge[1].equals(edge[0]))) {
                return true;
            }
        }
        return false;
    }

    //(x - center.x)² + (y - center.y)² <= radius²
    isPointInCircumcircle(point) {
        // Не проверяем точки самого треугольника
        if (this.containsPoint(point)) {
            return false;
        }
        
        const dx = point.x - this.circumcircle.center.x;
        const dy = point.y - this.circumcircle.center.y;
        const distanceSquared = dx * dx + dy * dy;
        return distanceSquared <= this.circumcircle.radius * this.circumcircle.radius + 1e-10;
    }

    //Формула площади треугольника через координаты
    area() {
        const [a, b, c] = this.points;
        return Math.abs(
            (a.x * (b.y - c.y) + b.x * (c.y - a.y) + c.x * (a.y - b.y)) / 2
        );
    }
}

class DelaunayTriangulation {
    constructor() {
        this.points = [];
        this.triangles = [];
        this.showTriangulation = true;
        this.showCircumcircles = false;
        this.isTriangulated = false;
    }
    
    addPoint(point) {
        // Проверяем, нет ли уже такой точки
        for (const existingPoint of this.points) {
            if (existingPoint.equals(point)) {
                return false;
            }
        }
        
        this.points.push(point);
        this.isTriangulated = false;
        this.triangles = [];

[];
        return true;
    }
    
    clearPoints() {
        this.points = [];
        this.triangles = [];
        this.isTriangulated = false;
    }
    
    // Выполнение триангуляции
    triangulate() {
        if (this.points.length < 3) {
            console.log("Для триангуляции нужно минимум 3 точки");
            this.triangles = [];
            this.isTriangulated = false;
            return false;
        }
        
        //Алгоритм Боуэра — Ватсона
        // Создаем супер-треугольник
        const canvas = document.getElementById('canvas');
        const superTriangle = this.createSuperTriangle(canvas.width, canvas.height);
        this.triangles = [superTriangle];

        for (const point of this.points) {
            const badTriangles = [];        
            // Находим все треугольники, в чью описанную окружность попадает точка
            for (const triangle of this.triangles) {
                if (triangle.isPointInCircumcircle(point)) {
                    badTriangles.push(triangle);
                }
            }  
            // Находим границу полигона
            const polygonEdges = [];
            //Для каждого "плохого" треугольника перебираем все его 3 ребра
            for (const triangle of badTriangles) {
                for (const edge of triangle.edges) {
                    let shared = false;              
                    for (const otherTriangle of badTriangles) {
                        if (triangle === otherTriangle) continue;
                        
                        if (otherTriangle.containsEdge(edge)) {
                            shared = true;// Нашли треугольник с таким же ребром
                            break;
                        }
                    }              
                    if (!shared) {
                        polygonEdges.push(edge);// Добавляем необщее ребро
                    }
                }
            }
            
            // Удаляем плохие треугольники
            this.triangles = this.triangles.filter(triangle => !badTriangles.includes(triangle));
            
            // Создаем новые треугольники из точки и ребер полигона
            for (const edge of polygonEdges) {
                const newTriangle = new Triangle(edge[0], edge[1], point);
                this.triangles.push(newTriangle);
            }
        }
        
        // Удаляем треугольники, содержащие вершины супер-треугольника
        this.triangles = this.triangles.filter(triangle => 
            !triangle.containsPoint(superTriangle.points[0]) &&
            !triangle.containsPoint(superTriangle.points[1]) &&
            !triangle.containsPoint(superTriangle.points[2])
        );
        
        this.isTriangulated = true;
        return true;
    }
    
    // Создание супер-треугольника
    createSuperTriangle(width, height) {
        const padding = Math.max(width, height) * 2;
        const p1 = new Point(-padding, -padding);
        const p2 = new Point(width + padding, -padding);
        const p3 = new Point(width / 2, height + padding);
        return new Triangle(p1, p2, p3);
    }
    
    draw(canvas) {
        const ctx = canvas.getContext('2d');
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        if (this.showTriangulation && this.isTriangulated && this.triangles.length > 0) {
            // Рисуем треугольники
            ctx.strokeStyle = '#3498db';
            ctx.lineWidth = 1.5;
            ctx.fillStyle = 'rgba(52, 152, 219, 0.1)';
            
            for (const triangle of this.triangles) {
                ctx.beginPath();
                ctx.moveTo(triangle.points[0].x, triangle.points[0].y);
                ctx.lineTo(triangle.points[1].x, triangle.points[1].y);
                ctx.lineTo(triangle.points[2].x, triangle.points[2].y);
                ctx.closePath();
                ctx.stroke();
                ctx.fill();
            }
            
            // Рисуем описанные окружности
            if (this.showCircumcircles) {
                ctx.strokeStyle = 'rgba(231, 76, 60, 0.7)';
                ctx.lineWidth = 1;
                ctx.setLineDash([5, 5]);
                
                for (const triangle of this.triangles) {                
                        ctx.beginPath();
                        ctx.arc(
                            triangle.circumcircle.center.x, 
                            triangle.circumcircle.center.y, 
                            triangle.circumcircle.radius, 
                            0, 
                            Math.PI * 2
                        );
                        ctx.stroke();
                        
                        // Центр окружности
                        ctx.fillStyle = 'rgba(231, 76, 60, 0.9)';
                        ctx.beginPath();
                        ctx.arc(
                            triangle.circumcircle.center.x, 
                            triangle.circumcircle.center.y, 
                            2, 
                            0, 
                            Math.PI * 2
                        );
                        ctx.fill();
                    
                }
                ctx.setLineDash([]);
            }
        }
        
        // Рисуем точки
        ctx.fillStyle = '#e74c3c';
        for (const point of this.points) {
            ctx.beginPath();
            ctx.arc(point.x, point.y, 4, 0, Math.PI * 2);
            ctx.fill();
            
        }
    }
}

// Инициализация приложения
document.addEventListener('DOMContentLoaded', function() {
    const canvas = document.getElementById('canvas');
    const delaunay = new DelaunayTriangulation();
    let isAddPointMode = true;
    
    // Установка размеров canvas
    function setupCanvas() {
        canvas.width = canvas.offsetWidth;
        canvas.height = canvas.offsetHeight;
        delaunay.draw(canvas);
    }
    
    setupCanvas();
    
    // Обработчики событий для кнопок
    document.getElementById('clearPoints').addEventListener('click', function() {
        delaunay.clearPoints();
        delaunay.draw(canvas);
    });
    
    document.getElementById('triangulateBtn').addEventListener('click', function() {
        if (delaunay.points.length < 3) {
            alert('Для триангуляции нужно минимум 3 точки!');
            return;
        }
        
        const success = delaunay.triangulate();
        if (success) {
            delaunay.draw(canvas);
        }
    });

document.getElementById('toggleCircumcircles').addEventListener('click', function() {
        delaunay.showCircumcircles = !delaunay.showCircumcircles;
        delaunay.draw(canvas);
    });
    
    document.getElementById('addPointMode').addEventListener('click', function() {
        isAddPointMode = !isAddPointMode;
        const button = document.getElementById('addPointMode');
        if (isAddPointMode) {
            button.classList.add('active');
            button.textContent = 'Режим добавления точек (включен)';
        } else {
            button.classList.remove('active');
            button.textContent = 'Режим добавления точек';
        }
    });
    
    // Обработчик кликов по canvas для добавления точек
    canvas.addEventListener('click', function(event) {
        if (!isAddPointMode) return;
        
        const rect = canvas.getBoundingClientRect();
        const x = event.clientX - rect.left;
        const y = event.clientY - rect.top;
        
        if (x >= 0 && x <= canvas.width && y >= 0 && y <= canvas.height) {
            const added = delaunay.addPoint(new Point(x, y));
            if (added) {
                delaunay.draw(canvas);
            }
        }
    });
});
