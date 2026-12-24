import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from 'recharts'

const COLORS = ['#10B981', '#4A6FA5', '#F59E0B']

const StatsChart = ({ data, includeMaintenance = true }) => {
  const chartData = [
    { name: 'With a free bed', value: data.available },
    { name: 'Full', value: data.occupied },
    ...(includeMaintenance ? [{ name: 'Maintenance', value: data.maintenance || 0 }] : []),
  ]

  return (
    <ResponsiveContainer width="100%" height={250}>
      <PieChart>
        <Pie
          data={chartData}
          cx="50%"
          cy="50%"
          innerRadius={60}
          outerRadius={80}
          paddingAngle={5}
          dataKey="value"
        >
          {chartData.map((entry, index) => (
            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
          ))}
        </Pie>
        <Tooltip 
          contentStyle={{ 
            backgroundColor: '#1C1917', 
            border: 'none', 
            borderRadius: '8px',
            color: '#F5F5F4'
          }}
        />
        <Legend />
      </PieChart>
    </ResponsiveContainer>
  )
}

export default StatsChart
