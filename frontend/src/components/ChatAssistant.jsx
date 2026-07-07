import React, { useState, useRef, useEffect, useContext } from 'react';
import { 
  Box, 
  TextField, 
  Button, 
  Typography, 
  Paper, 
  CircularProgress, 
  Avatar 
} from '@mui/material';
import SendIcon from '@mui/icons-material/Send';
import SmartToyIcon from '@mui/icons-material/SmartToy';
import PersonIcon from '@mui/icons-material/Person';
import { AuthContext } from '../context/AuthContext.js';

export default function ChatAssistant() {
  const { token } = useContext(AuthContext);
  const [messages, setMessages] = useState([
    {
      sender: 'ai',
      text: "Hello! I am your AI Team Assistant. I can summarize team reports, highlight current blockers, check individual member activities, and flag workload imbalances. How can I help you today?"
    }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const chatEndRef = useRef(null);

  // Auto-scroll chat to bottom
  const scrollToBottom = () => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, loading]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!input.trim() || loading) return;

    const userMessage = input.trim();
    setInput('');
    setMessages(prev => [...prev, { sender: 'user', text: userMessage }]);
    setLoading(true);

    try {
      const response = await fetch('/api/ai/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ message: userMessage })
      });

      const data = await response.json();
      
      if (!response.ok) {
        setMessages(prev => [...prev, { 
          sender: 'ai', 
          text: `Error: ${data.error || 'Failed to connect to AI server.'}` 
        }]);
      } else {
        setMessages(prev => [...prev, { sender: 'ai', text: data.reply }]);
      }
    } catch (err) {
      console.error(err);
      setMessages(prev => [...prev, { 
        sender: 'ai', 
        text: "Error: Unresolved connection error. Please check if backend is running." 
      }]);
    } finally {
      setLoading(false);
    }
  };

  // Helper to render basic markdown bold/lists beautifully
  const renderFormattedText = (text) => {
    const lines = text.split('\n');
    return lines.map((line, idx) => {
      let content = line;
      
      // Replace **text** with <strong>text</strong>
      const boldRegex = /\*\*(.*?)\*\*/g;
      let match;
      const elements = [];
      let lastIndex = 0;
      
      while ((match = boldRegex.exec(content)) !== null) {
        if (match.index > lastIndex) {
          elements.push(content.substring(lastIndex, match.index));
        }
        elements.push(<strong key={match.index}>{match[1]}</strong>);
        lastIndex = boldRegex.lastIndex;
      }
      if (lastIndex < content.length) {
        elements.push(content.substring(lastIndex));
      }

      // Check if it is a list item
      if (line.trim().startsWith('- ') || line.trim().startsWith('• ') || /^\d+\.\s/.test(line.trim())) {
        return (
          <Typography 
            key={idx} 
            variant="body2" 
            sx={{ pl: 2, display: 'list-item', listStyleType: 'disc', mb: 0.5, lineHeight: 1.6 }}
          >
            {elements.length > 0 ? elements : content}
          </Typography>
        );
      }

      return (
        <Typography key={idx} variant="body2" sx={{ mb: 1, minHeight: line.trim() === '' ? 12 : 'auto', lineHeight: 1.6 }}>
          {elements.length > 0 ? elements : content}
        </Typography>
      );
    });
  };

  return (
    <Box sx={{ height: 500, display: 'flex', flexDirection: 'column', bgcolor: 'background.default' }}>
      
      {/* Scrollable Chat Area */}
      <Box sx={{ flexGrow: 1, p: 3, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 2 }}>
        {messages.map((msg, idx) => {
          const isAI = msg.sender === 'ai';
          return (
            <Box 
              key={idx} 
              display="flex" 
              alignItems="flex-start" 
              gap={1.5}
              sx={{ alignSelf: isAI ? 'flex-start' : 'flex-end', maxWidth: '85%' }}
            >
              {isAI && (
                <Avatar sx={{ bgcolor: 'primary.main', width: 32, height: 32 }}>
                  <SmartToyIcon fontSize="small" />
                </Avatar>
              )}
              
              <Paper 
                elevation={0}
                sx={{ 
                  p: 2, 
                  borderRadius: isAI ? '0px 12px 12px 12px' : '12px 0px 12px 12px',
                  bgcolor: isAI ? 'background.paper' : 'primary.main',
                  color: isAI ? 'text.primary' : 'primary.contrastText',
                  border: isAI ? '1px solid #e2e8f0' : 'none'
                }}
              >
                {isAI ? (
                  renderFormattedText(msg.text)
                ) : (
                  <Typography variant="body2" sx={{ whiteSpace: 'pre-wrap' }}>
                    {msg.text}
                  </Typography>
                )}
              </Paper>

              {!isAI && (
                <Avatar sx={{ bgcolor: 'secondary.light', width: 32, height: 32 }}>
                  <PersonIcon fontSize="small" />
                </Avatar>
              )}
            </Box>
          );
        })}

        {loading && (
          <Box display="flex" alignItems="center" gap={1.5} sx={{ alignSelf: 'flex-start' }}>
            <Avatar sx={{ bgcolor: 'primary.main', width: 32, height: 32 }}>
              <SmartToyIcon fontSize="small" />
            </Avatar>
            <Paper elevation={0} sx={{ p: 2, borderRadius: '0px 12px 12px 12px', bgcolor: 'background.paper', border: '1px solid #e2e8f0', display: 'flex', alignItems: 'center', gap: 1 }}>
              <CircularProgress size={16} />
              <Typography variant="body2" color="text.secondary">AI is compiling report context...</Typography>
            </Paper>
          </Box>
        )}
        
        <div ref={chatEndRef} />
      </Box>

      {/* Input box */}
      <Box 
        component="form" 
        onSubmit={handleSend}
        sx={{ 
          p: 2, 
          bgcolor: 'background.paper', 
          borderTop: '1px solid #e2e8f0', 
          display: 'flex', 
          gap: 2, 
          alignItems: 'center' 
        }}
      >
        <TextField
          fullWidth
          size="small"
          placeholder="Ask something (e.g. 'Summarize blockers' or 'What did Alex do last week?')"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={loading}
          autoComplete="off"
        />
        <Button 
          type="submit" 
          variant="contained" 
          color="primary" 
          disabled={loading || !input.trim()}
          endIcon={<SendIcon />}
          sx={{ height: 40, px: 3 }}
        >
          Send
        </Button>
      </Box>

    </Box>
  );
}
