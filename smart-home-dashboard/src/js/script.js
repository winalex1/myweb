// script.js - interactive dashboard with Highcharts
document.addEventListener('DOMContentLoaded', () => {
    // Simulated appliances with current power draw (W) and daily usage history
    const appliances = {
        light: { name: '燈光', status: true, currentW: 40, daily: randomSeries(24, 5, 60) },
        fridge: { name: '冰箱', status: true, currentW: 120, daily: randomSeries(24, 80, 160) },
        ac: { name: '冷氣', status: false, currentW: 800, daily: randomSeries(24, 200, 900) },
        tv: { name: '電視', status: false, currentW: 90, daily: randomSeries(24, 20, 150) },
    };

    // Aggregate weekly and monthly simulated kWh
    const weeklyData = randomSeries(7, 30, 120); // kWh per day for 7 days
    const monthlyData = randomSeries(30, 20, 140); // kWh per day for 30 days

    // UI refs
    const applianceListEl = document.getElementById('appliance-list');
    const weeklyUsageEl = document.getElementById('weekly-usage');
    const monthlyUsageEl = document.getElementById('monthly-usage');
    const peakTimeEl = document.getElementById('peak-time');
    const highestApplianceEl = document.getElementById('highest-appliance');

    // Chart containers
    let lineChart, pieChart;
    let showing = 'week';

    // Helpers
    function randomSeries(n, min, max){
        const arr=[]; for(let i=0;i<n;i++) arr.push(Math.round(min + Math.random()*(max-min))); return arr;
    }

    function sum(arr){return arr.reduce((a,b)=>a+b,0)}

    // Render appliance list
    function renderAppliances(){
        applianceListEl.innerHTML = '';
        for(const key of Object.keys(appliances)){
            const a = appliances[key];
            const div = document.createElement('div');
            div.className = 'appliance-item';
            div.innerHTML = `
                <div>
                    <div class="name">${a.name}</div>
                    <div class="status">${a.status? '開啟' : '關閉'} · ${a.currentW} W</div>
                </div>
                <div>
                    <button class="${a.status? '' : 'off'}" data-key="${key}">${a.status? '關閉' : '開啟'}</button>
                </div>
            `;
            applianceListEl.appendChild(div);
        }

        // attach handlers
        applianceListEl.querySelectorAll('button').forEach(btn=>{
            btn.addEventListener('click', e=>{
                const k = btn.getAttribute('data-key');
                appliances[k].status = !appliances[k].status;
                // simulate currentW change when toggled
                appliances[k].currentW = appliances[k].status ? appliances[k].currentW : 0;
                renderAppliances();
                updateCharts();
                updateStats();
            })
        })
    }

    // Compute highest appliance and peak hour based on daily sums
    function computeInsights(){
        // current highest by currentW
        const highest = Object.values(appliances).reduce((a,b)=> a.currentW > b.currentW ? a : b);

        // peak hour: sum across appliances' daily hourly series
        const hours = Array(24).fill(0);
        for(const k in appliances){
            const arr = appliances[k].daily;
            arr.forEach((v,i)=> hours[i]+=v);
        }
        const maxHour = hours.indexOf(Math.max(...hours));
        return { highest: highest.name, peakHour: `${maxHour}:00 - ${maxHour+1}:00` };
    }

    function updateStats(){
        weeklyUsageEl.innerText = `${Math.round(sum(weeklyData))} kWh`;
        monthlyUsageEl.innerText = `${Math.round(sum(monthlyData))} kWh`;
        const insights = computeInsights();
        peakTimeEl.innerText = insights.peakHour;
        highestApplianceEl.innerText = insights.highest;
    }

    // Charts
    function initCharts(){
        // Line chart for weekly/monthly
        lineChart = Highcharts.chart('energy-container', {
            chart: { backgroundColor: 'transparent', type: 'area' },
            title: { text: null },
            xAxis: { categories: showing==='week' ? ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'] : Array.from({length:30},(_,i)=>`Day ${i+1}`), labels:{style:{color:'#9aa1a8'}}},
            yAxis: { title:{text:'kWh'}, labels:{style:{color:'#9aa1a8'}}},
            tooltip:{shared:true, valueSuffix:' kWh'},
            series: [{ name: showing==='week' ? '本週' : '本月', data: showing==='week' ? weeklyData : monthlyData, color: 'rgba(91,140,255,0.9)', fillOpacity:0.15 }],
            credits: { enabled:false },
            legend:{enabled:false}
        });

        // Pie chart for appliance share
        const pieData = Object.keys(appliances).map(k=>({name: appliances[k].name, y: sum(appliances[k].daily)}));
        pieChart = Highcharts.chart('appliance-pie', {
            chart:{type:'pie', backgroundColor:'transparent'},
            title:{text:null},
            tooltip:{pointFormat:'{series.name}: <b>{point.percentage:.1f}%</b>'},
            plotOptions:{pie:{allowPointSelect:true, cursor:'pointer', dataLabels:{enabled:false}}},
            series:[{name:'比例', colorByPoint:true, data: pieData}], credits:{enabled:false}
        });
    }

    function updateCharts(){
        if(!lineChart) return;
        const seriesData = showing==='week' ? weeklyData : monthlyData;
        lineChart.update({ xAxis: { categories: showing==='week' ? ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'] : Array.from({length:30},(_,i)=>`Day ${i+1}`) } });
        lineChart.series[0].setData(seriesData);

        const pieData = Object.keys(appliances).map(k=>({name: appliances[k].name, y: sum(appliances[k].daily)}));
        pieChart.series[0].setData(pieData);
    }

    // toggle handlers
    document.getElementById('btn-week').addEventListener('click', ()=>{ showing='week'; setActiveToggle('btn-week'); updateCharts(); });
    document.getElementById('btn-month').addEventListener('click', ()=>{ showing='month'; setActiveToggle('btn-month'); updateCharts(); });

    function setActiveToggle(id){ document.querySelectorAll('.toggle').forEach(el=>el.classList.remove('active')); document.getElementById(id).classList.add('active'); }

    // init
    renderAppliances();
    initCharts();
    updateStats();

    // Expose for debug
    window._dashboard = { appliances, updateCharts, updateStats };
});