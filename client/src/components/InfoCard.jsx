import React from "react";
import { Card, CardContent, Typography, Box } from '@mui/material';

export default function InfoCard({ title, value, note, icon, color = 'primary' }) {
  return (
    <Card
      sx={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        background: `linear-gradient(135deg, ${color === 'primary' ? '#0b5ed7' : color === 'secondary' ? '#38a3ff' : '#ffffff'} 0%, ${color === 'primary' ? '#4d8dff' : color === 'secondary' ? '#75c2ff' : '#f5f7fb'} 100%)`,
        color: color === 'primary' || color === 'secondary' ? 'white' : 'text.primary',
        transition: 'transform 0.3s ease-in-out, box-shadow 0.3s ease-in-out',
        '&:hover': {
          transform: 'translateY(-4px)',
          boxShadow: '0 8px 25px rgba(0,0,0,0.15)',
        },
        borderRadius: 3,
        position: 'relative',
        overflow: 'hidden',
        '&::before': {
          content: '""',
          position: 'absolute',
          top: 0,
          right: 0,
          width: '100px',
          height: '100px',
          background: 'rgba(255,255,255,0.1)',
          borderRadius: '50%',
          transform: 'translate(30px, -30px)',
        },
      }}
    >
      <CardContent sx={{ flexGrow: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', position: 'relative', zIndex: 1 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
          {icon && <Box sx={{ mr: 1, opacity: 0.8 }}>{icon}</Box>}
          <Typography variant="h6" component="div" sx={{ opacity: 0.8 }}>
            {title}
          </Typography>
        </Box>
        <Typography variant="h4" component="div" sx={{ fontWeight: 'bold', mb: 1 }}>
          {value}
        </Typography>
        {note && (
          <Typography variant="body2" sx={{ opacity: 0.7 }}>
            {note}
          </Typography>
        )}
      </CardContent>
    </Card>
  );
}
